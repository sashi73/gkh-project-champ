/* GKH Project Champ: 🌿 ESG & Sustainability (one menu item). A reporting entity (an organisation for one reporting year) has the same
   kind of section menu as a project: Setup (Overview, Organisation, Standards, Materiality) · Environment · Social · Governance ·
   Carbon avoidance · Reporting (Sustainability Statement, ESG Report, Records).
   The data is scored on the server (netlify/lib/esg.mjs); the AI (DeepSeek) writes the narrative; the documents are laid out here with
   the document studio (admin-studio.js), in the same designed format as the project charter and plan, as PDF and Word.
   Brought up to date from the GKH Carbon, Social and Governance Intelligence tools (no API keys in the browser; the console's own AI).
   The design and the iteration log: docs/ESG-REGISTRY.md */
(function () {
  'use strict';
  var M = window.MBS; if (!M) return;
  var api = M.api, esc = M.esc, toast = M.toast, fail = M.fail, $ = M.$;
  var view = function () { return document.getElementById('view'); };
  var SC = null, V = { id: '', tab: 'overview', e: null, calc: null, cover: null, docs: {}, timer: 0, saving: false, again: false, ai: {} };
  var nf = function (v, d) { return v == null || v === '' || isNaN(v) ? '–' : Number(v).toLocaleString('en-AU', { maximumFractionDigits: d == null ? 0 : d }); };
  var tco = function (v) { return v == null ? 'Not measured' : nf(v, v < 100 ? 1 : 0) + ' tCO2e'; };
  var pl = function (n, w) { return nf(n) + ' ' + w + (Number(n) === 1 ? '' : 's'); };
  var rag = function (s) { return s == null ? 'grey' : s >= 70 ? 'green' : s >= 45 ? 'amber' : 'red'; };
  var rid = function () { return Date.now().toString(36) + Math.random().toString(36).slice(2, 10); };
  var when = function (t) { return t ? new Date(t).toLocaleString('en-AU', { day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' }) : ''; };
  var schema = function () { return SC ? Promise.resolve(SC) : api('esgSchema', {}).then(function (d) { SC = d; SC.sec = {}; d.sections.forEach(function (s) { SC.sec[s.id] = s; }); SC.std = {}; d.standards.forEach(function (s) { SC.std[s.id] = s; }); return SC; }); };

  /* ---------- the section menu: the same grouped, icon tab bar as a project ---------- */
  var GROUPS = [
    ['Setup', 'esetup', [['overview', 'Overview'], ['org', 'Organisation'], ['standards', 'Standards'], ['material', 'Material topics'], ['achieve', 'Achievements']]],
    ['Environment', 'eenv', [['carbon', 'Scope 1 & 2'], ['scope3', 'Scope 3'], ['resources', 'Energy, water & waste'], ['climate', 'Climate risk']]],
    ['Social', 'esoc', [['workforce', 'Workforce & safety'], ['rights', 'Human rights'], ['community', 'Community']]],
    ['Governance', 'egov', [['board', 'Board'], ['ethics', 'Ethics & risk'], ['certs', 'Certifications'], ['policies', 'Policies']]],
    ['Carbon avoidance & credits', 'eavoid', [['avoid', 'Avoided emissions'], ['credits', 'Carbon credits'], ['pricing', 'Pricing & CBAM']]],
    ['Control', 'ectl', [['stake', 'Stakeholders'], ['raid', 'RAID log'], ['lessons', 'Lessons learned']]],
    ['Reporting', 'erep', [['statement', 'Statement'], ['report', 'ESG report'], ['records', 'Records'], ['ask', 'Ask AI']]]];
  var ICO = {
    overview: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
    org: '<path d="M4 21V5l8-3 8 3v16"/><path d="M9 21v-5h6v5M8 8h.01M12 8h.01M16 8h.01M8 12h.01M12 12h.01M16 12h.01"/>', standards: '<path d="M7 3h8l4 4v14H7z"/><path d="M15 3v4h4M10 12l2 2 4-4M10 17h6"/>',
    achieve: '<path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0z"/><path d="M7 6H4a3 3 0 0 0 3 4M17 6h3a3 3 0 0 1-3 4"/>',
    material: '<path d="M4 20V4M4 20h16"/><circle cx="9" cy="14" r="1.6"/><circle cx="14" cy="9" r="2.2"/><circle cx="17" cy="15" r="1.3"/>',
    carbon: '<path d="M7 18a4 4 0 0 1-.6-7.96A6 6 0 0 1 18 9a4.5 4.5 0 0 1 .5 9z"/><path d="M9.5 14.5h1.5M13 14.5h2"/>', scope3: '<circle cx="5" cy="12" r="2.2"/><circle cx="19" cy="6" r="2.2"/><circle cx="19" cy="18" r="2.2"/><path d="M7 11l10-4M7 13l10 4"/>',
    resources: '<path d="M12 3s6 6.6 6 11a6 6 0 0 1-12 0c0-4.4 6-11 6-11z"/><path d="M9.5 15a2.5 2.5 0 0 0 2.5 2.5"/>', climate: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
    workforce: '<circle cx="9" cy="8" r="3.2"/><path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6"/><circle cx="17" cy="9" r="2.5"/><path d="M16 14.2c2.8.3 5 2.6 5 5.8"/>', rights: '<path d="M12 21s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 11c0 5.6-7 10-7 10z"/>',
    community: '<path d="M3 21h18M5 21V10l7-5 7 5v11"/><path d="M10 21v-6h4v6"/>', board: '<rect x="3" y="9" width="18" height="6" rx="1.5"/><path d="M6 15v5M18 15v5M8 9V6M12 9V5M16 9V6"/>',
    ethics: '<path d="M12 3 4 6v6c0 4.5 3.3 8 8 9 4.7-1 8-4.5 8-9V6z"/><path d="m9 12 2 2 4-4"/>', certs: '<circle cx="12" cy="9" r="6"/><path d="m9 14.5-2 6.5 5-3 5 3-2-6.5"/>', policies: '<path d="M7 3h8l4 4v14H7z"/><path d="M15 3v4h4"/><path d="M10 11h6M10 14h6M10 17h4"/>',
    avoid: '<path d="M12 21c-4-3-7-6.5-7-11a7 7 0 0 1 14 0c0 4.5-3 8-7 11z"/><path d="M9 11.5c1.5-1 4.5-1 6 0M12 7v8"/>', pricing: '<path d="M4 7h16M4 12h10M4 17h7"/><circle cx="18" cy="16" r="3"/><path d="M18 14.5v3M16.8 16h2.4"/>', credits: '<rect x="3" y="6" width="18" height="12" rx="2"/><path d="M3 10h18M7 15h4"/>',
    statement: '<path d="M6 3h9l4 4v14H6z"/><path d="M9 10h7M9 14h7M9 18h4"/>', report: '<path d="M4 5a2 2 0 0 1 2-2h12v16H6a2 2 0 0 0-2 2z"/><path d="M4 19a2 2 0 0 1 2-2h12M9 7h6M9 11h6"/>', records: '<path d="M3 6a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><path d="M8 13h8"/>' };
  ICO.ask = '<path d="M12 3l1.8 4.7L18.5 9.5l-4.7 1.8L12 16l-1.8-4.7L5.5 9.5l4.7-1.8z"/><path d="M19 15l.8 2.2 2.2.8-2.2.8L19 21l-.8-2.2-2.2-.8 2.2-.8z"/>';
  ICO.stake = '<circle cx="9" cy="8" r="3.2"/><path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6"/><circle cx="17" cy="9" r="2.5"/><path d="M16 14.2c2.8.3 5 2.6 5 5.8"/>';
  ICO.raid = '<rect x="3" y="3" width="8" height="8" rx="1.5"/><rect x="13" y="3" width="8" height="8" rx="1.5"/><rect x="3" y="13" width="8" height="8" rx="1.5"/><rect x="13" y="13" width="8" height="8" rx="1.5"/>';
  ICO.lessons = '<path d="M12 3a6 6 0 0 0-3.5 10.9V17h7v-3.1A6 6 0 0 0 12 3z"/><path d="M9.5 20h5M10.5 22h3"/>';
  var CTL = { stake: 'stk', raid: 'raid', lessons: 'lessons' };   // 🧭 the Control registers (admin-esgctl.js)
  var PIL = { env: ['carbon', 'scope3', 'resources', 'climate'], soc: ['workforce', 'rights', 'community'], gov: ['board', 'ethics', 'certs'] };
  var pillarOf = function (t) { return PIL.env.indexOf(t) >= 0 ? 'env' : PIL.soc.indexOf(t) >= 0 ? 'soc' : PIL.gov.indexOf(t) >= 0 ? 'gov' : ''; };
  // long single words may break with a hyphen, so the whole menu fits on one screen
  var SOFT = { org: 'Organi\u00adsation', achieve: 'Achieve\u00adments', certs: 'Certifi\u00adcations', stake: 'Stake\u00adholders', standards: 'Stand\u00adards', community: 'Commu\u00adnity', statement: 'State\u00adment', overview: 'Over\u00adview', workforce: 'Workforce & safety', resources: 'Energy, water & waste' };
  function tabsHtml() {
    return '<nav class="tabs ptabs esg-tabs" id="planTabs" aria-label="ESG report sections">' + GROUPS.map(function (g) {
      return '<div class="ptg ptg-' + g[1] + '" style="--n:' + g[2].length + '" role="group" aria-label="' + esc(g[0]) + '"><span class="ptg-h">' + esc(g[0]) + '</span><div class="ptg-row">' + g[2].map(function (t) {
        return '<a class="tab' + (V.tab === t[0] ? ' on' : '') + '" href="#esg/' + esc(V.id) + '/' + t[0] + '"' + (V.tab === t[0] ? ' aria-current="page"' : '') + ' title="' + esc(t[1]) + '"><i class="pt-ic"><svg viewBox="0 0 24 24" aria-hidden="true">' + (ICO[t[0]] || ICO.overview) + '</svg></i><span>' + esc(SOFT[t[0]] || t[1]) + '</span></a>'; }).join('') + '</div></div>'; }).join('') + '</nav>';
  }
  // ⚖ the jurisdiction (the main country of operation): the standards expected there, which of them this report uses, the others chosen, and the human-rights rules
  function jurHtml() {
    var e = V.e, o = e.org || {}, c = ctyOf(o.country, true), chosen = e.std || [], exp = stdFor(c), rs = ((V.calc || {}).soc || {}).rightsScope || {};
    var nm = function (id) { var x = SC.std[id] || {}; return x.short || x.name || id; }, chip = function (id, on) { return '<a class="jur-chip' + (on ? ' on' : '') + '" href="#esg/' + esc(V.id) + '/standards" title="' + esc((SC.std[id] || {}).name || id) + (on ? ': in this report' : ': expected here, not chosen yet') + '">' + (on ? '✓ ' : '○ ') + esc(nm(id)) + '</a>'; };
    var extra = chosen.filter(function (id) { return exp.indexOf(id) < 0 && SC.std[id]; });
    var upd = !!(c && rs.country && String(rs.country).toLowerCase() !== c[0].toLowerCase());   // the rights note is from a save of another country still on its way
    if (!c) return '<div class="card jur jur-warn" role="note">⚖ <b>No country of operation yet.</b> Choose it under <a href="#esg/' + esc(V.id) + '/org">Organisation</a>: the standards, the emission factors and the human-rights rules follow it.</div>';
    return '<div class="card jur" role="note"><div class="jur-h">⚖ <b>' + esc(c[0]) + '</b> <span class="muted">main country of operation: the standards and rules below follow it</span></div>' +
      '<div class="jur-row"><span class="jur-k">Standards for ' + esc(c[0]) + '</span>' + exp.map(function (id) { return chip(id, chosen.indexOf(id) >= 0); }).join('') + '</div>' +
      (extra.length ? '<div class="jur-row"><span class="jur-k">Also in this report</span>' + extra.map(function (id) { return chip(id, true); }).join('') + '</div>' : '') +
      '<div class="jur-row jur-notes"><span class="jur-k">Human rights</span><span>' + (upd ? 'Updating for ' + esc(c[0]) + '…' : rs.indigenous === false ? 'Indigenous peoples items: not applicable in ' + esc(c[0]) + ' (they do not count for or against).' : 'Indigenous peoples items apply in ' + esc(c[0]) + '.') + (rs.msNote && !upd ? ' ' + esc(rs.msNote) : '') + '</span></div></div>';
  }
  function tile(k, v, s, c) { return '<div class="card kpi rag-card rag-b-' + (c || 'grey') + '"><div class="k">' + esc(k) + ' <span class="dot dot-' + (c || 'grey') + '"></span></div><div class="v" style="font-size:20px">' + esc(v) + '</div><div class="s">' + esc(s) + '</div></div>'; }
  function tilesHtml() {
    var c = V.calc, e = V.e, std = (e.std || []).map(function (s) { return (SC.std[s] || {}).id; }).filter(Boolean);
    return tile('Environment', c.env.score + ' / 100', tco(c.em.total) + (c.em.intensity != null ? ' · ' + nf(c.em.intensity, 1) + ' t per $M' : ''), rag(c.env.score)) +
      tile('Social', c.soc.score + ' / 100', (c.soc.womenPct != null ? c.soc.womenPct + '% women' : 'workforce not entered') + ((e.workforce || {}).ltifr != null ? ' · LTIFR ' + e.workforce.ltifr : ''), rag(c.soc.score)) +
      tile('Governance', c.gov.score + ' / 100', 'GRI 2 alignment ' + c.gov.gri + '%' + ((e.board || {}).indepPct != null ? ' · ' + e.board.indepPct + '% independent' : ''), rag(c.gov.score)) +
      tile('Report readiness', c.readiness + '%', (std.length ? std.length + ' standard' + (std.length === 1 ? '' : 's') + ' chosen' : 'choose your standards') + (c.avoid.total ? ' · ' + tco(c.avoid.total) + ' avoided' : ''), rag(c.readiness));
  }

  /* ---------- 📋 the list of reporting entities ---------- */
  function listPage() {
    view().innerHTML = '<div class="empty">Loading ESG reports…</div>';
    return Promise.all([schema(), api('esgList', {})]).then(function (r) {
      var L = r[1].ents || [];
      view().innerHTML = '<div class="row plan-head" style="margin-bottom:12px"><h2 style="font-size:21px">🌿 ESG &amp; Sustainability reporting</h2><span class="muted">Measure, score and report environment, social and governance performance against the standards you report to</span><span class="sp"></span>' +
          '<select class="btn" id="esgSample" aria-label="Start with a sample" style="max-width:290px"><option value="-">🧪 Start with a sample…</option>' + (SC.samples || [['', 'Logistics group (Australia and Malaysia)']]).map(function (x) { return '<option value="' + esc(x[0]) + '">' + esc(x[1]) + '</option>'; }).join('') + '</select><button class="btn btn-gold" id="esgNew" type="button">＋ New report</button></div>' +
        '<div class="card esg-intro"><div class="esg-steps">' + [['1', 'Set up', 'The organisation, the reporting year and the standards: AASB S1 and S2, IFRS S1 and S2, ESRS / CSRD, GRI, TCFD, SASB, CDP, Bursa Malaysia and more.'],
          ['2', 'Measure', 'Environment, Social and Governance data, with Scope 1, 2 and 3 emissions worked out from your factor set, and the emissions your solutions avoid.'],
          ['3', 'Report', '✨ Champ writes a Sustainability Statement (up to 15 pages) or a full ESG Report (about 60 pages, never more than 100), as PDF or Word, with a content index for each standard.']].map(function (s) {
          return '<div class="esg-step"><b>' + s[0] + '</b><div><h4>' + s[1] + '</h4><p class="muted">' + s[2] + '</p></div></div>'; }).join('') + '</div></div>' +
        (L.length ? '<div class="esg-cards">' + L.map(function (x) {
          return '<a class="card esg-ent" href="#esg/' + esc(x.id) + '/overview"><div class="row" style="gap:8px"><b class="esg-ent-n">' + esc(x.name) + '</b><span class="sp"></span><span class="pill">' + esc(x.year || 'Year not set') + '</span></div>' +
            '<div class="muted" style="font-size:13px;margin:2px 0 10px">' + esc(x.industry || 'Industry not set') + '</div><div class="esg-ent-k"><span><small>ESG score</small><b class="t-' + rag(x.esg) + '">' + (x.esg == null ? '–' : x.esg) + '</b></span><span><small>Emissions</small><b>' + (x.total ? nf(x.total) : '–') + '</b><small>tCO2e</small></span></div>' +
            '<div class="esg-std">' + (x.std || []).map(function (s) { return '<span>' + esc(stdShort(s)) + '</span>'; }).join('') + '</div><small class="muted">Updated ' + esc(when(x.updated)) + '</small></a>'; }).join('') + '</div>'
          : '<div class="card empty" style="padding:36px">No ESG reports yet. <b>＋ New report</b> to start one, or <b>🧪 Start with a sample</b> to see a finished example.</div>');
      $('#esgNew').onclick = newEntity;
      $('#esgSample').onchange = function () { var b = this, k = b.value; if (k === '-') return; b.disabled = true; api('esgSample', { kind: k }).then(function (d) { toast(k === 'au1' ? 'Sample ready: FY2026, with its FY2025 report for the year-on-year comparison' : 'Sample report ready'); location.hash = '#esg/' + d.entity.id + '/overview'; }).catch(function (e) { b.disabled = false; b.value = '-'; fail(e); }); };
    });
  }
  function stdShort(s) { var x = (SC.standards || []).filter(function (t) { return t.id === s; })[0]; if (x && x.short) return x.short; return { AASB_S2: 'AASB S2', AASB_S1: 'AASB S1', IFRS_S1: 'IFRS S1', IFRS_S2: 'IFRS S2', ESRS: 'ESRS', GRI: 'GRI', TCFD: 'TCFD', SASB: 'SASB', CDP: 'CDP', BURSA: 'Bursa', GHGP: 'GHG Protocol', ISO14064: 'ISO 14064', NGER: 'NGER', SGX: 'SGX', NZCS: 'NZ CS', TNFD: 'TNFD', SDG: 'SDGs' }[s] || s; }
  function newEntity() {
    M.modal('<h2>🌿 New ESG report</h2><p class="muted" style="margin:4px 0 12px">One report is one organisation for one reporting year. You can change everything later.</p><div class="form">' +
      '<label class="full">Organisation name<input id="enName" maxlength="120" placeholder="e.g. GKH Consultancy Sdn Bhd"></label><label>Reporting year<input id="enYear" maxlength="20" placeholder="e.g. FY2026"></label>' +
      '<label>Industry sector<select id="enInd" data-search="an industry"><option value="">Choose…</option>' + indOpts('') + '</select></label>' +
      '<label>Main country<input id="enCty" list="esgCountryList" autocomplete="off" maxlength="80" placeholder="Type three letters, e.g. Mal">' + countryList() + '</label>' +
      '<label>Currency<select id="enCur">' + ((SC.sec.org.fields.filter(function (f) { return f[0] === 'currency'; })[0] || [])[3] || ['AUD']).map(function (x) { return '<option' + (x === 'AUD' ? ' selected' : '') + '>' + x + '</option>'; }).join('') + '</select></label></div>' +
      '<p class="muted" style="font-size:12.5px;margin:8px 0 0">The country sets the currency, the usual reporting standards (Australia: AASB S2; Malaysia: Bursa Malaysia; Japan: SSBJ…) and the emission factors. The industry gives its usual material topics starting ratings. You can change all of them later.</p>' +
      '<div class="actions" style="justify-content:space-between"><button class="btn" id="enAnn" type="button" title="Read the company details and the year\'s achievements from its annual or sustainability report">📄 Start from an annual report</button><span><button class="btn" data-close type="button">Cancel</button> <button class="btn btn-gold" id="enGo" type="button">Create</button></span></div>');
    $('#enAnn').onclick = function () { annualModal({ create: true, year: $('#enYear').value.trim() }); };
    $('#enCty').oninput = $('#enCty').onchange = function () { var c = ctyOf(this.value); if (c) $('#enCur').value = c[2]; };
    $('#enName').focus();
    $('#enGo').onclick = function () { var b = this; b.disabled = true; api('esgCreate', { name: $('#enName').value, year: $('#enYear').value, industry: $('#enInd').value, country: $('#enCty').value, currency: $('#enCur').value })
      .then(function (d) { M.closeModal && M.closeModal(); var m = document.getElementById('modal'); if (m && m.open) m.close && m.close(); location.hash = '#esg/' + d.entity.id + '/org'; }).catch(function (e) { b.disabled = false; fail(e); }); };
  }

  /* ---------- the reporting entity ---------- */
  var DOCS = {};   // report id → its last narratives
  // 📋 the report run as a project: the CEO (super user) and the CFO set it up, because it carries the costing and billing
  function canProj() { var me = M.me || {}; return !me.scope && !!(me.owner || me.role === 'CFO'); }
  var PJ_BILL = [['Initiation complete', 20], ['Training and data collection complete', 30], ['Draft delivered', 20], ['Final delivery', 20], ['Close-out and handover', 10]];
  var PJ_CT = [['fixed', 'Fixed price (lump sum)'], ['cost', 'Time and materials (cost-plus)'], ['target', 'Target cost (shared savings and overruns)'], ['gmp', 'Guaranteed maximum price (GMP)'], ['internal', 'Internal (no billing)']];
  function wdays(a, b) { var n = 0, d = new Date(a + 'T00:00:00Z'), e = new Date(b + 'T00:00:00Z'); for (var k = 0; d <= e && k < 900; k++, d.setUTCDate(d.getUTCDate() + 1)) { var w = d.getUTCDay(); if (w && w !== 6) n++; } return n; }
  function wend(a, n) { var d = new Date(a + 'T00:00:00Z'), w0 = d.getUTCDay(), k = w0 && w0 !== 6 ? 1 : 0; while (k < n) { d.setUTCDate(d.getUTCDate() + 1); var w = d.getUTCDay(); if (w && w !== 6) k++; } return d.toISOString().slice(0, 10); }
  function projModal(again) {
    var e = V.e, o = e.org || {}, id = V.id, cur = o.currency || 'AUD', me = M.me || {};
    var CL = (SC.countries || []), CODES = {}; CL.forEach(function (c) { CODES[c[2]] = CODES[c[2]] || c[0]; });
    // a country name or a currency code (AUD, USD, GBP, MYR, SAR, SGD …) gives the currency
    var curOf = function (v) { v = String(v || '').trim(); var up = v.toUpperCase(), m = up.match(/^([A-Z]{3})\b/); if (m && CODES[m[1]]) return m[1]; var c = CL.filter(function (x) { return x[0].toLowerCase() === v.toLowerCase(); })[0]; return c ? c[2] : ''; };
    var dmy = function (iso) { return /^\d{4}-\d{2}-\d{2}$/.test(iso || '') ? iso.slice(8, 10) + '/' + iso.slice(5, 7) + '/' + iso.slice(0, 4) : ''; };
    var isoOf = function (t) { var m = String(t || '').trim().match(/^(\d{1,2})[\/.\-](\d{1,2})[\/.\-](\d{4})$/); if (!m) return ''; var d = new Date(Date.UTC(+m[3], +m[2] - 1, +m[1])); return d.getUTCDate() === +m[1] && d.getUTCMonth() === +m[2] - 1 ? d.toISOString().slice(0, 10) : ''; };
    var dbox = function (nm, iso, lbl) { return '<label>' + lbl + '<span class="esg-in esg-date pj-date"><input type="text" inputmode="numeric" maxlength="10" placeholder="DD/MM/YYYY" data-pjd="' + nm + '" value="' + dmy(iso) + '"><button type="button" class="pj-cal" data-pjpick="' + nm + '" title="Pick from a calendar" tabindex="-1">📅</button><input type="date" name="' + nm + '" value="' + (iso || '') + '" class="pj-nat" tabindex="-1" aria-hidden="true"></span></label>'; };
    var t0 = new Date(); t0.setUTCDate(t0.getUTCDate() + ((8 - t0.getUTCDay()) % 7 || 7)); var st0 = t0.toISOString().slice(0, 10);   // next Monday
    M.modal('<h2>📋 Run ' + esc(o.name || 'this report') + ' as a project</h2><p class="muted" style="margin:-4px 0 10px">Sets up <b>' + esc((o.name || 'The company') + ' ESG & Sustainability Project') + '</b> in the <b>ESG &amp; Sustainability Program</b>: a consulting plan with the Gantt chart and critical path, costs, billing, and the Control tabs filled from this report (stakeholders, RAID log, lessons). You can then manage it here or in the project view.</p>' +
      '<form id="pjF" class="form">' + dbox('start', st0, 'Start date') + dbox('end', '', 'End date') +
      '<label>Duration (working days)<input type="number" name="days" min="15" max="400" value="45"></label><label>Project manager<input name="manager" maxlength="80" value="' + esc(me.name || '') + '"></label>' +
      '<label>Contract type<select name="ctype">' + PJ_CT.map(function (c) { return '<option value="' + c[0] + '">' + esc(c[1]) + '</option>'; }).join('') + '</select></label>' +
      '<label>Currency<input name="cur" list="pjCurList" autocomplete="off" placeholder="Type a country or a code: AUD, USD, GBP, MYR, SAR, SGD" value="' + esc(cur) + '"><small class="muted" id="pjCurNote"></small></label>' +
      '<datalist id="pjCurList">' + Object.keys(CODES).sort().map(function (k) { return '<option value="' + k + '">' + esc(k + ' (' + CODES[k] + ')') + '</option>'; }).join('') + CL.map(function (c) { return '<option value="' + esc(c[0]) + '">' + esc(c[2]) + '</option>'; }).join('') + '</datalist>' +
      '<label>Lead consultant rate (per hour, <span data-pjcur>' + esc(cur) + '</span>)<input type="number" name="rateLead" min="0" step="5" value="250"></label><label>Analyst rate (per hour, <span data-pjcur>' + esc(cur) + '</span>)<input type="number" name="rateAnalyst" min="0" step="5" value="150"></label>' +
      '<div class="full pj-bill" id="pjBill"><label>Margin (%)<input type="number" name="margin" min="0" max="90" value="20"></label><label>Contract value (<span data-pjcur>' + esc(cur) + '</span>, before tax)<input type="number" name="contract" min="0" step="100" placeholder="Worked out: costs + margin"></label>' +
        '<div class="full"><b style="font-size:13px">Billing milestones</b> <small class="muted">the share of the contract invoiced when each is reached</small>' +
        PJ_BILL.map(function (b, i) { return '<div class="row pj-ms"><span>' + (i + 1) + '. ' + esc(b[0]) + '</span><span class="sp"></span><input type="number" min="0" max="100" step="1" data-pjms="' + i + '" value="' + b[1] + '" aria-label="' + esc(b[0]) + ' (%)"> %</div>'; }).join('') +
        '<div class="row pj-ms"><b>Total</b><span class="sp"></span><b id="pjTot">100%</b></div></div></div>' +
      '<p class="muted full" id="pjDates" style="margin:4px 0 0"></p>' +
      '<div class="row full" style="gap:8px;justify-content:flex-end;margin-top:10px"><button type="button" class="btn" data-close>Cancel</button><button type="submit" class="btn btn-gold" id="pjGo">Set up the project</button></div></form>');
    var f = $('#pjF'), dates = function (src) {
      var a = f.start.value, b = f.end.value, n = Math.round(Number(f.days.value) || 0);
      if (a && src === 'end' && b > a) f.days.value = n = wdays(a, b); else if (a && n > 0) f.end.value = b = wend(a, n);
      $('#pjDates').textContent = a && b ? n + ' working days, ' + dmy(a) + ' to ' + dmy(b) + ' (weekends off)' : '';
      f.querySelectorAll('[data-pjd]').forEach(function (t) { if (document.activeElement !== t) t.value = dmy(f.elements[t.getAttribute('data-pjd')].value); });
    }, tot = function () { var t = [].reduce.call(f.querySelectorAll('[data-pjms]'), function (s0, x) { return s0 + (Number(x.value) || 0); }, 0); $('#pjTot').textContent = Math.round(t * 10) / 10 + '%'; $('#pjTot').style.color = Math.abs(t - 100) < 0.05 ? '' : '#B42318'; return t; };
    f.start.onchange = function () { dates('start'); }; f.days.oninput = function () { dates('days'); }; f.end.onchange = function () { dates('end'); };
    // the DD/MM/YYYY boxes: typed (8 digits are spaced out), checked, then put in the hidden date field; the 📅 opens the calendar
    f.querySelectorAll('[data-pjd]').forEach(function (t) { var nm = t.getAttribute('data-pjd'), n = f.elements[nm];
      t.addEventListener('input', function () { var v = t.value.replace(/[^\d]/g, ''); if (/^\d{8}$/.test(v) && !/\D/.test(t.value)) t.value = v.slice(0, 2) + '/' + v.slice(2, 4) + '/' + v.slice(4); });
      t.addEventListener('change', function () { if (!t.value.trim()) { n.value = ''; dates(nm); return; } var iso = isoOf(t.value); if (!iso) { toast('Type the date as DD/MM/YYYY, e.g. 07/12/2026', true); t.value = dmy(n.value); return; } n.value = iso; dates(nm); }); });
    f.querySelectorAll('[data-pjpick]').forEach(function (b0) { b0.onclick = function () { var n = f.elements[b0.getAttribute('data-pjpick')]; try { n.showPicker(); } catch (er) { n.focus(); } }; });
    var curSet = function () { var c = curOf(f.cur.value); f.querySelectorAll('[data-pjcur]').forEach(function (x) { x.textContent = c || '?'; }); $('#pjCurNote').textContent = c ? (c !== f.cur.value.trim().toUpperCase() ? c + ', ' : '') + 'as used in ' + CODES[c] + (CL.filter(function (x) { return x[2] === c; }).length > 1 ? ' and others' : '') : 'Type a country, or a code such as AUD, USD, GBP, MYR, SAR, SGD'; return c; };
    f.cur.oninput = curSet; f.cur.onchange = function () { var c = curSet(); if (c) f.cur.value = c; }; curSet();
    f.ctype.onchange = function () { $('#pjBill').hidden = f.ctype.value === 'internal'; };
    f.querySelectorAll('[data-pjms]').forEach(function (x) { x.oninput = tot; }); dates('days'); tot();
    f.onsubmit = function (ev) {
      ev.preventDefault(); var internal = f.ctype.value === 'internal';
      if (!internal && Math.abs(tot() - 100) >= 0.05) return toast('The billing milestones must add up to 100%.', true);
      var cc = curOf(f.cur.value); if (!cc) { f.cur.focus(); return toast('Choose the currency: type a country, or a code such as AUD, USD, GBP, MYR, SAR, SGD.', true); }
      if (!f.start.value) return toast('Type the start date as DD/MM/YYYY.', true);
      var go = $('#pjGo'); go.disabled = true; go.textContent = 'Setting up…';
      api('esgProjectSetup', { id: id, start: f.start.value, end: f.end.value, days: f.days.value, manager: f.manager.value, ctype: f.ctype.value, rateLead: f.rateLead.value, rateAnalyst: f.rateAnalyst.value, margin: f.margin.value, contract: f.contract.value, currency: cc, again: !!again,
        bill: [].map.call(f.querySelectorAll('[data-pjms]'), function (x) { return Number(x.value) || 0; }) }).then(function (r) {
        V.project = { core: r.core, name: r.name || ((o.name || '') + ' ESG & Sustainability Project') };
        var money = function (n) { return (r.currency || cc) + ' ' + Math.round(n || 0).toLocaleString('en-AU'); };
        M.modal('<h2>✅ ' + esc(V.project.name) + '</h2>' + (r.existed ? '<p>This report already has its project.</p>' :
          '<p>Set up in the <b>' + esc(r.program) + '</b>: ' + r.tasks + ' tasks over ' + r.days + ' working days (' + esc(dmy(r.start)) + ' to ' + esc(dmy(r.end)) + '), budget ' + esc(money(r.budget)) + (r.contract ? ', contract ' + esc(money(r.contract)) + ' billed at 5 milestones' : ', internal (no billing)') + '. The scope, ' + r.stakeholders + ' stakeholder' + (r.stakeholders === 1 ? '' : 's') + ', ' + r.risks + ' risks, ' + r.issues + ' issues and the RAID log are ready' + (r.fromReport && !(r.fromReport.risks && r.fromReport.issues) ? ' (from this report where it had them, and the usual ESG reporting ones otherwise)' : ', from this report') + '. SWMS is switched off and BOM / BOQ is on.</p>') +
          '<div class="row" style="gap:8px;justify-content:flex-end;margin-top:12px"><button type="button" class="btn" data-close>Stay here</button><a class="btn btn-gold" href="#plan/' + esc(r.core) + '" id="pjOpen">Open the project</a></div>');
        var op = $('#pjOpen'); if (op) op.onclick = function () { M.closeModal(); };
        if (V.id === id) draw();
      }).catch(function (er) { go.disabled = false; go.textContent = 'Set up the project'; fail(er); });
    };
  }
  function load(id) { return api('esgGet', { id: id }).then(function (d) { V.id = d.entity.id; V.e = d.entity; V.vaultFill = d.vaultFill || null; V.calc = d.calc; V.cover = d.cover; V.docs = DOCS[d.entity.id] = d.docs || {}; V.project = d.project || null; return brandPrep(V.e).catch(function () { /* the magazine falls back to a GKH style */ }); }); }
  // after an AI job: copy the server's document history, log and insights onto the report object the form uses (never replace it)
  function mergeMeta(ent) { return api('esgGet', { id: ent.id }).then(function (d) { ent.docs = d.entity.docs; ent.log = d.entity.log; ent.insights = d.entity.insights; DOCS[ent.id] = Object.assign(DOCS[ent.id] || {}, d.docs || {}); }); }
  function entityPage(id, tab) {
    var known = {}; GROUPS.forEach(function (g) { g[2].forEach(function (t) { known[t[0]] = 1; }); });
    var fq = String(tab || '').split('?'), want = (fq[1] || '').match(/(?:^|&)f=([^&]+)/); tab = fq[0];   // "board?f=board.meetings": open the tab at that field
    V.tab = known[tab] ? tab : 'overview';
    var go = function () { draw(); if (want) setTimeout(function () { var p = decodeURIComponent(want[1]).split('.'), el = document.getElementById('ef-' + p[0] + '-' + p[1]);
      if (!el) return; el.scrollIntoView({ block: 'center', behavior: 'smooth' }); var box = el.closest('label') || el; box.classList.add('esg-fixhere'); setTimeout(function () { box.classList.remove('esg-fixhere'); }, 4000); try { el.focus({ preventScroll: true }); } catch (e) { el.focus(); } }, 250); };
    if (V.e && V.id === id) { go(); return Promise.resolve(); }
    view().innerHTML = '<div class="empty">Loading the report…</div>';
    // a save still running for this report finishes first, so the form is loaded with the saved revision
    return schema().then(function () { return Q[id] ? saveNow(id).catch(function () {}) : null; }).then(function () { return load(id); }).then(go);
  }
  function draw() {
    var e = V.e, o = e.org || {};
    document.title = (o.name || 'ESG report') + ' · ESG · GKH Project Champ';
    view().innerHTML = '<div class="row plan-head" style="margin-bottom:12px"><a class="btn btn-sm" href="#esg">← ESG reports</a><h2 style="font-size:21px">' + esc(o.name || 'Untitled') + '</h2><span class="muted">' + esc([o.year, o.industry, o.country].filter(Boolean).join(' · ')) + '</span><span class="sp"></span>' +
      '<span class="esg-saved muted" id="esgSaved" aria-live="polite"></span>' + (o.name ? '<a class="btn btn-sm" id="esgVault" href="#svault/' + esc(String(o.name || '').toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60)) + '/performance" title="This company\'s Sustainability vault: data by month, evidence, suppliers, progress">🗄 Vault</a>' : '') + (V.project && V.project.missing ? '<button class="btn btn-sm" id="esgProjGone" type="button" title="This report\'s project plan is not in Blobs yet">📋 Project plan ⏳</button>' : V.project ? '<a class="btn btn-sm" id="esgProj" href="#plan/' + esc(V.project.core) + '" title="' + esc(V.project.name) + ': the Gantt chart, critical path, costs, billing and Control tabs">📋 Project plan</a>' : canProj() ? '<button class="btn btn-sm" id="esgProjNew" type="button" title="Set this report up as a project: program, plan, costing, billing and Control tabs">📋 Run as a project</button>' : '') + '<button class="btn btn-sm btn-ai" id="esgAsk" type="button" title="Ask about this report or ESG in general">✨ Ask AI</button><button class="btn btn-sm" id="esgBumi" type="button" title="Call Bumi, the ESG audit lead: she checks the figures against the evidence (or type Bumi)">🌍 Bumi</button><button class="btn btn-sm" id="esgImp" type="button">📥 Import</button><button class="btn btn-sm" id="esgAnn" type="button" title="Read company details, achievements and figures from an annual or sustainability report">📄 Annual report</button><button class="btn btn-sm" id="esgCf" type="button" title="A private link for the client to fill in its own ESG data: it goes straight into this report and the Sustainability vault">🔗 Client form</button><button class="btn btn-sm" id="esgDel" type="button" title="Delete this ESG report">🗑</button></div>' +
      '<div id="esgJur">' + jurHtml() + '</div><div class="grid pkpis" id="esgTiles">' + tilesHtml() + '</div>' + tabsHtml() + '<div id="esgBody"></div>';
    $('#esgImp').onclick = function () { flush().catch(function () {}); importModal(); };
    $('#esgAnn').onclick = function () { flush().catch(function () {}); annualModal({}); };
    $('#esgCf').onclick = function () { flush().catch(function () {}); clientForms(); };
    // the button shows how the client links stand: overdue, submitted, or the next due date
    (function (id) { api('esgCfList', { esg: id }).then(function (d) { var b = $('#esgCf'); if (!b || V.id !== id) return; var L = d.requests || [], today = new Date().toISOString().slice(0, 10), od = L.filter(function (r) { return r.status !== 'submitted' && r.due && r.due < today; }).length, sub = L.filter(function (r) { return r.status === 'submitted'; }).length, nx = L.filter(function (r) { return r.status !== 'submitted' && r.due && r.due >= today; }).map(function (r) { return r.due; }).sort()[0];
      if (!L.length) return; b.innerHTML = '🔗 Client form <span class="pill" style="margin-left:4px;' + (od ? 'background:#fde8e6;color:#b42318' : sub === L.length ? 'background:#e3f4ec;color:#0f7a5c' : '') + '">' + (od ? od + ' overdue' : sub === L.length ? '✓ submitted' : nx ? 'due ' + dt(nx) : sub + '/' + L.length + ' in') + '</span>'; }).catch(function () {}); })(V.id);
    $('#esgBumi').onclick = function () { if (M.bumi) M.bumi.show({ org: o.name || '', id: V.id }); else toast('Reload the page to call Bumi.', true); };
    var pn = $('#esgProjNew'); if (pn) pn.onclick = function () { flush().catch(function () {}); projModal(); };
    var pg0 = $('#esgProjGone'); if (pg0) pg0.onclick = function () {   // ⏳ the plan was made while Champ ran on the database, and is still there
      M.modal('<h2>📋 ' + esc(V.project.name) + '</h2><p>This project was set up while Champ was running on the database (Neon), so its plan is still there. It comes back here when the database\'s data is brought across into Blobs (Admin › Data explorer › <b>Bring the database\'s newer data across</b>), once the database is reachable again.</p><p class="muted">Don\'t want to wait? Set the project up again now. When the old plan comes back later, it shows as a separate project you can archive.</p>' +
        '<div class="row" style="gap:8px;justify-content:flex-end;margin-top:12px"><button class="btn" data-close>Wait for it</button>' + (canProj() ? '<button class="btn btn-gold" id="pjAgain">Set it up again now</button>' : '') + '</div>');
      var ag = $('#pjAgain'); if (ag) ag.onclick = function () { M.closeModal(); projModal(true); };
    };
    $('#esgAsk').onclick = function () { if (!M.esgAi) return toast('Reload the page to use Ask AI.', true); var aid = V.id; flush().then(function () { if (V.id !== aid) return; location.hash = '#esg/' + encodeURIComponent(V.id) + '/ask'; }, function (e) { toast('Your latest changes are not saved yet, so the AI would read older figures: ' + ((e && e.message) || 'try again'), true); }); };
    $('#esgDel').onclick = function () { M.confirmBox('Delete this ESG report?', 'This deletes <b>' + esc(o.name || 'this report') + '</b>, its data, its AI narratives and its history. It cannot be undone.', 'Delete', true).then(function (ok) { if (!ok) return; api('esgDelete', { id: V.id }).then(function () { V.e = null; toast('Deleted'); location.hash = '#esg'; }).catch(fail); }); };
    var on = view().querySelector('#planTabs .tab.on'); if (on && on.scrollIntoView) try { on.scrollIntoView({ block: 'nearest', inline: 'center' }); } catch (x) {}
    body();
    if (M.esgNotes) M.esgNotes.attach(V.id, V.tab);   // 🗒 sticky notes on the report (admin-esgnotes.js)
  }
  /* ---------- ⚖️ the national corporate governance code: what it is, and how we apply it, theme by theme ---------- */
  function govOf(e) { var L = SC.govCodes || [], std = (e && e.std) || [], cn = String(((e && e.org) || {}).country || '').toLowerCase(), c = (SC.countries || []).filter(function (x) { return x[0].toLowerCase() === cn; })[0];
    var own = c ? L.filter(function (g) { return g.iso === c[1]; })[0] : null; return own && std.indexOf(own.id) >= 0 ? own : L.filter(function (g) { return std.indexOf(g.id) >= 0; })[0] || null; }
  // the register as a table in the report and the statement: only recorded themes (a theme not yet recorded is a gap shown in the editor, not printed)
  // 🎯 the SDGs a project or solution most likely serves, worked out from its name and kind (no AI): the person can change it
  var SDG_RULES = [[/solar|photovolt|\bpv\b|wind|hydro|geotherm|renewable|green (power|electricity)|\bppa\b|biomass power|battery|storage/i, [7, 13]], [/efficien|\bled\b|lighting|hvac|chiller|insulat|retrofit|heat pump|smart meter|building management|\bbms\b/i, [7, 13]],
    [/\bev\b|electric (vehicle|truck|bus|fleet|delivery|van)|fleet|e-?bike|bicycle|rail|transit|logistic|route optimi|shipping|freight|aviation|\bsaf\b|sustainable aviation/i, [9, 11, 13]], [/recycl|circular|reuse|re-use|refurbish|packaging|plastic|waste|compost|upcycl/i, [12, 13]],
    [/water|rainwater|wastewater|desalin|irrigat/i, [6]], [/mangrove|ocean|marine|reef|seagrass|coastal|blue carbon/i, [13, 14]], [/tree|forest|reforest|afforest|peat|soil|biodivers|wetland|rewild|nature/i, [13, 15]],
    [/cookstove|clean cooking/i, [3, 7, 13]], [/farm|agricultur|crop|food|regenerative|fertili[sz]/i, [2, 12, 13]], [/hydrogen|biogas|biofuel|biomethane|fuel switch|electrif|boiler|kiln|furnace/i, [7, 9, 13]],
    [/carbon capture|\bccs\b|\bccus\b|direct air/i, [9, 13]], [/digital|cloud|software|remote work|telepresence|virtuali[sz]/i, [9, 13]], [/training|educat|school|skill/i, [4]], [/health|clinic|hospital|clean air/i, [3]], [/housing|community|city|urban/i, [11]]];
  var SDG_CAT = { 'Renewable energy': [7, 13], 'Energy efficiency': [7, 13], 'Fleet electrification and low-emission transport': [11, 13], 'Circularity and recycling': [12, 13], 'Product or service that cuts customer emissions': [9, 13], 'Process and fuel switching': [9, 13], 'Nature-based solutions': [13, 15], 'Other': [13] };
  function sdgFor(name, cat) { var n = String(name || ''), got = []; if (!n.trim() || /^new project or solution$/i.test(n.trim())) return ''; SDG_RULES.forEach(function (r) { if (r[0].test(n)) got = got.concat(r[1]); }); if (!got.length) got = SDG_CAT[cat] || [13];
    var u = got.filter(function (v, i) { return got.indexOf(v) === i; }).sort(function (a, b) { return a - b; }).slice(0, 3); return u.map(function (v) { return 'SDG ' + v; }).join(', '); }
  M.esgSdgFor = sdgFor;
  // 🔗 the crosswalk: each figure entered once, and everywhere it is reported and tagged
  function crosswalk() { var id = V.id, FW = ['GRI', 'ESRS', 'ISSB', 'VS', 'BURSA'], FWN = { GRI: 'GRI', ESRS: 'ESRS (revised)', ISSB: 'IFRS S2', VS: 'VS', BURSA: 'Bursa' };
    api('esgCrosswalk', { id: id }).then(function (d) { var el = $('#cwBox'); if (!el || V.id !== id) return; var fmt = function (r) { return r.value == null ? '<span class="muted">not in the data</span>' : '<b>' + Number(r.value).toLocaleString('en-US') + '</b> ' + esc(r.unit === '%' ? '%' : r.unit); };
      el.innerHTML = '<details' + (V.cwOpen ? ' open' : '') + ' id="cwD"><summary style="cursor:pointer"><b>🔗 Crosswalk: enter once, report everywhere</b> <span class="muted" style="font-size:13px">' + d.filled + ' of ' + d.total + ' data points filled, reported in ' + d.uses + ' places across GRI, the revised ESRS, IFRS S2, the Voluntary Standard, Bursa and their XBRL taxonomies</span></summary>' +
        '<div class="table-wrap" style="margin-top:8px"><table class="tbl cw-tbl"><thead><tr><th>Data point</th><th>Value</th>' + FW.map(function (k) { return '<th>' + FWN[k] + '</th>'; }).join('') + '<th>XBRL</th></tr></thead><tbody>' +
        d.rows.map(function (r) { return '<tr' + (r.value == null ? ' class="cw-empty"' : '') + '><td><b>' + esc(r.label) + '</b><br><small class="muted">' + esc(r.from) + '</small></td><td>' + fmt(r) + '</td>' + FW.map(function (k) { return '<td>' + (r.refs[k] ? esc(r.refs[k]) : '<span class="muted">·</span>') + '</td>'; }).join('') +
          '<td><small>' + Object.keys(r.xbrl).map(function (k) { return '<span title="' + esc(r.xbrl[k]) + '" class="cw-x">' + esc(k.toUpperCase()) + '</span>'; }).join(' ') + '</small></td></tr>'; }).join('') + '</tbody></table></div>' +
        '<div class="row" style="justify-content:space-between;gap:8px;flex-wrap:wrap;margin-top:8px"><small class="muted">ESRS IDs are EFRAG\'s datapoint IDs for the revised ESRS. Hover an XBRL badge for the concept name. The three XBRL downloads take their names from this table.</small><button type="button" class="btn btn-sm" id="cwGraph" title="This report as a knowledge graph (JSON-LD): the organisation, the period, each data point and value, and where each is reported and tagged">🕸 Knowledge graph (JSON-LD)</button></div></details>';
      $('#cwD').ontoggle = function () { V.cwOpen = this.open; };
      $('#cwGraph').onclick = function () { api('esgGraph', { id: id }).then(function (g) { var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(g.graph, null, 2)], { type: 'application/ld+json' })); a.download = g.file; document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 2000); toast('🕸 Knowledge graph downloaded'); }, fail); };
    }).catch(function (e) { var el = $('#cwBox'); if (el) el.innerHTML = '<p class="err">' + esc(e.message) + '</p>'; }); }
  // ⚖ the legal register: each topic's international instruments and the national laws of every country the organisation operates in
  function lawCard() { var L = (V.calc || {}).laws; if (!L || !L.rows) return ''; var ai = L.ai, busy = V.lawBusy === V.id;
    var lawList = function (n) { return n.na ? '<span class="muted">Not applicable</span>' : n.laws.length ? n.laws.map(function (l) { return esc(l.t) + (l.ai ? ' <sup class="lr-ai" title="Identified by AI' + (ai && ai.reviewed ? ', checked by legal counsel' : ': to be checked by legal counsel') + '">' + (ai && ai.reviewed ? '✓' : '†') + '</sup>' : '') + (l.eu ? ' <span class="cw-x" title="EU law: applies in every member state">EU</span>' : ''); }).join('<br>') : '<span class="muted">' + (L.gaps.indexOf(n.country) >= 0 ? 'Not in Champ\'s library: ✨ map it with AI' : '–') + '</span>'; };
    return '<details' + (V.lrOpen ? ' open' : '') + ' id="lrD"><summary style="cursor:pointer"><b>⚖ Laws and international standards</b> <span class="muted" style="font-size:13px">' + L.rows.length + ' topics × ' + L.countries.length + ' countr' + (L.countries.length === 1 ? 'y' : 'ies') + ' (' + L.countries.map(function (c) { return esc(c.name); }).join(', ') + '), with the ILO, UN and OECD instruments</span></summary>' +
      (L.countries.length ? '' : '<p class="muted" style="margin:8px 0 0">Enter the main country of operation (and the entities and sites) in the Organisation tab.</p>') +
      '<div class="table-wrap" style="margin-top:8px"><table class="tbl cw-tbl lr-tbl"><thead><tr><th>Topic</th><th>International</th>' + L.countries.map(function (c) { return '<th>' + esc(c.name) + '</th>'; }).join('') + '</tr></thead><tbody>' +
      L.rows.map(function (r) { return '<tr><td><b>' + esc(r.topic) + '</b>' + (r.note ? '<br><small class="muted">' + esc(r.note) + '</small>' : '') + '</td><td><small>' + r.international.map(esc).join('<br>') + '</small></td>' + r.national.map(function (n) { return '<td><small>' + lawList(n) + '</small></td>'; }).join('') + '</tr>'; }).join('') + '</tbody></table></div>' +
      '<div class="row" style="justify-content:space-between;gap:8px;flex-wrap:wrap;margin-top:8px"><small class="muted">National laws from Champ\'s library (checked ' + esc(L.checked) + ')' + (ai ? '; † identified by AI on ' + esc(dt(new Date(ai.at).toISOString().slice(0, 10))) + (ai.reviewed ? ', checked by legal counsel (' + esc(ai.reviewedBy) + ', ' + esc(dt(ai.reviewedOn)) + ')' : ', to be checked by legal counsel before publication') : '') + '. A summary to prompt a check, not legal advice.</small>' +
      '<span class="row" style="gap:6px"><button type="button" class="btn btn-sm btn-gold" id="lrAi"' + (busy ? ' disabled' : '') + ' title="The AI maps the laws of the countries outside Champ\'s library, and writes how each topic applies to this organisation">' + (busy ? '✨ Mapping…' : ai ? '✨ Map again with AI' : L.gaps.length ? '✨ Map ' + esc(L.gaps.join(', ')) + ' with AI' : '✨ Add how each applies to us (AI)') + '</button>' +
      (ai ? '<button type="button" class="btn btn-sm" id="lrRev">' + (ai.reviewed ? '↺ Mark as not checked' : '✓ Checked by legal counsel') + '</button><button type="button" class="btn btn-sm" id="lrClr" title="Remove the AI\'s entries">Remove AI entries</button>' : '') + '</span></div></details>'; }
  function lawWire() { var d = $('#lrD'); if (!d) return; var id = V.id; d.ontoggle = function () { V.lrOpen = this.open; };
    var redraw = function () { var b = $('#lrBox'); if (b && V.id === id) { b.innerHTML = lawCard(); lawWire(); } };
    $('#lrAi').onclick = function () { V.lawBusy = id; V.lrOpen = true; redraw(); toast('✨ Mapping the laws: about a minute');
      bg({ mode: 'esgLawMap', esg: id }, function () { V.lawBusy = null; if (V.id !== id) return; load(id).then(function () { redraw(); toast('⚖ Laws mapped: check the entries marked † with legal counsel'); }); }, function (e) { V.lawBusy = null; redraw(); fail(e); }); };
    var rv = $('#lrRev'); if (rv) rv.onclick = function () { var on = !(V.calc.laws.ai || {}).reviewed, go = function (who) { api('esgLawReview', { id: id, reviewed: on, by: who }).then(function (r) { if (V.id !== id) return; V.calc.laws = r.laws; redraw(); toast(on ? '✓ Marked as checked by legal counsel' : 'Marked as not yet checked'); }, fail); };
      if (!on) return go(''); var who = window.prompt('Who checked the AI\'s entries? (name and role, e.g. Jane Tan, General Counsel)', ''); if (who && who.trim()) go(who.trim()); };
    var cl = $('#lrClr'); if (cl) cl.onclick = function () { M.confirmBox('Remove the AI\'s entries?', 'The laws the AI identified and its notes are removed from the legal register. Champ\'s library entries stay.', 'Remove', true).then(function (ok) { if (!ok) return; api('esgLawReview', { id: id, clear: true }).then(function (r) { if (V.id !== id) return; V.calc.laws = r.laws; redraw(); }, fail); }); };
  }
  function ownCode(e) { var cn = String(((e && e.org) || {}).country || '').toLowerCase(), c = (SC.countries || []).filter(function (x) { return x[0].toLowerCase() === cn; })[0]; return c ? (SC.govCodes || []).filter(function (g) { return g.iso === c[1]; })[0] || null : null; }
  function govTable(e) { var g = govOf(e), reg = (e && e.govreg) || {}; if (!g) return null;
    var R = (SC.govThemes || []).filter(function (t) { var x = reg[t[0]]; return x && (x.how || x.st === 'Not applicable'); }).map(function (t) { var x = reg[t[0]]; return [{ t: t[1], b: true }, x.st || '', x.how || '', x.ev || '']; });
    if (!R.length) return null; var ev = R.some(function (r) { return r[3]; });
    var vol = ((V.calc || {}).govFit || {}).level === 'optional';
    return { t: 'table', title: 'How we apply the ' + g.name + (vol ? ' (applied voluntarily)' : ' (' + g.regime.split(' (')[0].toLowerCase() + ')'), head: ev ? ['Theme', 'Status', 'How we apply it', 'Evidence'] : ['Theme', 'Status', 'How we apply it'], rows: ev ? R : R.map(function (r) { return r.slice(0, 3); }), widths: ev ? [1.5, 1, 3.6, 1.3] : [1.6, 1, 4.2], size: 7.4 }; }
  function polPointer() { return '<div class="card pol-move" style="margin-top:14px"><div><b>📜 Policies</b> <span class="muted">Code of conduct, whistleblowing, anti-bribery, health and safety, human rights and more: Champ drafts them for this organisation, ready for legal review and board approval.</span></div><a class="btn btn-sm btn-gold" href="#esg/' + esc(V.id) + '/policies">Open Policies</a></div>'; }
  function wirePol(b) {   // 📜 an approved policy is added to the Evidence of the governance code themes it supports
    if (M.policies && b.querySelector('#polBox')) M.policies.wire(V.id, V.e, function (themes, line) { V.e.govreg = V.e.govreg || {};
      (themes || []).forEach(function (k) { var x = V.e.govreg[k] = V.e.govreg[k] || {}, ev = String(x.ev || ''); if (ev.indexOf(line.split(' (v')[0]) < 0) x.ev = (ev ? ev.replace(/[;\s]+$/, '') + '; ' : '') + line; });
      touch('govreg'); }); }
  function govCard() {
    var g = govOf(V.e), TH = SC.govThemes || [], ST = SC.govStatus || [], reg = V.e.govreg || {};
    // ⚖️ who the code is for: expected of a listed company, recommended for a large one, voluntary for a small or medium unlisted company
    var fit = (V.calc || {}).govFit || {}, own = ownCode(V.e), FITL = { expected: ['Expected: listed company', 'pol-ok'], recommended: ['Recommended: large company', 'pol-dr'], optional: ['Voluntary for this company', 'pol-unk'] }, fl = FITL[fit.level];
    if (!g) return '<div class="card" style="margin-top:14px"><h3 style="margin:0 0 4px">⚖️ Governance code' + (fl ? ' <span class="pol-pill ' + fl[1] + '" style="vertical-align:middle">' + fl[0] + '</span>' : '') + '</h3>' +
      (own && fit.level ? '<p style="margin:4px 0 8px;font-size:13.5px">' + esc(fit.why) + '</p><button type="button" class="btn btn-sm' + (fit.level === 'optional' ? '' : ' btn-gold') + '" id="govUse" data-code="' + esc(own.id) + '">' + (fit.level === 'optional' ? 'Use ' + esc(own.short) + ' voluntarily' : 'Apply ' + esc(own.short)) + '</button>' : '<p class="muted" style="margin:0">No corporate governance code is ticked. Tick one under <b>Standards › Governance codes</b> if you want to report against it' + (own ? '' : ' (Champ ticks the main country\'s code for a listed company)') + '.</p>') + '</div>' + polPointer();   // 📜 the policies do not need a code to be ticked
    var done = TH.filter(function (t) { var x = reg[t[0]]; return x && x.st && (x.how || x.st === 'Not applicable'); }).length;
    return '<div class="card esg-gov" style="margin-top:14px"><div class="row" style="align-items:flex-start;gap:10px;flex-wrap:wrap"><div style="flex:1;min-width:260px"><h3 style="margin:0">⚖️ ' + esc(g.name) + '</h3><p class="muted" style="margin:4px 0 0;font-size:13px">' + esc(g.issuer) + ' · <b>' + esc(g.regime) + '</b></p></div>' +
      (fl ? '<span class="pol-pill ' + fl[1] + '" title="' + esc(fit.why || '') + '">' + fl[0] + '</span>' : '') + '<span class="pill">' + done + ' of ' + TH.length + ' themes recorded</span><button type="button" class="btn btn-sm btn-gold" id="govFill">✨ Draft from this report</button>' + (Object.keys(reg).length ? '<button type="button" class="btn btn-sm" id="govClr" title="Clear every theme: status, how we apply it and evidence, including what the AI drafted">🗑 Clear the register</button>' : '') + '</div>' +
      (fit.level === 'optional' || fit.level === 'recommended' ? '<div class="gov-vol' + (fit.level === 'optional' ? '' : ' rec') + '" role="note"><b>' + (fit.level === 'optional' ? '⚠ Voluntary for this company: ' + esc(g.short) + ' does not have to be applied or reported.' : 'Recommended, not required: ' + esc(g.short) + ' is written for listed companies.') + '</b><span>' + esc(fit.why || '') + ' If you keep it, the report says it is applied voluntarily.</span><button type="button" class="btn btn-sm" id="govStop" data-code="' + esc(g.id) + '">Stop using this code</button></div>' : '') +
      '<details style="margin:10px 0"><summary style="cursor:pointer;font-weight:600">What this code is, and who must apply it</summary><div style="font-size:13.5px;line-height:1.55;margin-top:6px"><p style="margin:4px 0"><b>Who:</b> ' + esc(g.who) + '</p><p style="margin:4px 0"><b>From when:</b> ' + esc(g.effective) + '</p><p style="margin:4px 0"><b>How it is built:</b> ' + esc(g.structure) + '</p>' +
      '<p style="margin:8px 0 2px"><b>What it asks for in particular</b></p><ul style="margin:0 0 6px 18px;padding:0">' + (g.asks || []).map(function (a) { return '<li>' + esc(a) + '</li>'; }).join('') + '</ul><p class="muted" style="margin:6px 0 0;font-size:12.5px">Check the current version at ' + esc(g.url) + ' before publishing. Champ paraphrases the code; it never quotes it.</p></div></details>' +
      '<p class="muted" style="font-size:13px;margin:6px 0 10px">How we apply the code, by the 12 themes every code covers (its own principles map onto them). This goes into the governance chapter of the ESG report and the statement, and into the content index.</p>' +
      '<div class="table-wrap"><table class="tbl esg-tbl"><thead><tr><th style="width:24%">Theme</th><th style="width:17%">Status</th><th>How we apply it (or the departure and our alternative)</th><th style="width:20%">Evidence</th></tr></thead><tbody>' +
      TH.map(function (t) { var x = reg[t[0]] || {};
        return '<tr><td><b>' + esc(t[1]) + '</b><br><small class="muted">' + esc(t[2]) + '</small></td><td><select data-gov="' + t[0] + '" data-gk="st"><option value="">Not yet recorded</option>' + ST.map(function (s0) { return '<option' + (x.st === s0 ? ' selected' : '') + '>' + esc(s0) + '</option>'; }).join('') + '</select>' + (x.ai ? '<br><small class="muted">✨ drafted: check it</small>' : '') + (x.st || x.how || x.ev ? '<br><button type="button" class="linkbtn" data-govclr="' + t[0] + '" title="Clear this theme">Clear</button>' : '') + '</td>' +
          '<td><textarea data-gov="' + t[0] + '" data-gk="how" rows="3" maxlength="2400" placeholder="How we apply this">' + esc(x.how || '') + '</textarea></td><td><textarea data-gov="' + t[0] + '" data-gk="ev" rows="3" maxlength="600" placeholder="e.g. Board charter, Integrated report p.42">' + esc(x.ev || '') + '</textarea></td></tr>'; }).join('') + '</tbody></table></div></div>' + polPointer();
  }
  function wireGov(b) {
    b.querySelectorAll('[data-gov]').forEach(function (el) { el.addEventListener(el.tagName === 'SELECT' ? 'change' : 'input', function () {
      var k = el.getAttribute('data-gov'), f = el.getAttribute('data-gk'); V.e.govreg = V.e.govreg || {}; var x = V.e.govreg[k] = V.e.govreg[k] || {}; x[f] = el.value; delete x.ai; touch('govreg'); }); });
    var fb = $('#govFill'); if (fb) fb.onclick = govFillRun;
    var gc = $('#govClr'); if (gc) gc.onclick = function () { var ent = V.e; M.confirmBox('Clear the register?', 'Every theme is cleared: the status, how you apply it and the evidence, including what the AI drafted. The report and the content index no longer show it until you fill it in again.', 'Clear', true).then(function (ok) { if (!ok || V.e !== ent) return; V.e.govreg = {}; touch('govreg'); body(); toast('Register cleared'); }); };
    b.querySelectorAll('[data-govclr]').forEach(function (el) { el.onclick = function () { var k = el.getAttribute('data-govclr'); if (V.e.govreg) delete V.e.govreg[k]; touch('govreg'); body(); }; });
    var gs = $('#govStop'); if (gs) gs.onclick = function () { var id = gs.getAttribute('data-code'), ent = V.e; M.confirmBox('Stop using this code?', 'It is unticked in the Standards tab and left out of the report. What you recorded in the register is kept, in case you use it again.', 'Stop using it', true).then(function (ok) { if (!ok || V.e !== ent) return; V.e.std = (V.e.std || []).filter(function (x) { return x !== id; }); touch('std'); body(); }); };
    var gu = $('#govUse'); if (gu) gu.onclick = function () { var id = gu.getAttribute('data-code'); V.e.std = (V.e.std || []).filter(function (x) { return x !== id; }).concat(id); touch('std'); body(); };
  }
  function govFillRun() {
    var ent = V.e, g = govOf(ent), G0 = {}; if (!g) return;
    M.modal('<h2>✨ ' + esc(g.short) + ' register</h2><p class="ask-think" style="margin:8px 0">Champ is drafting how you apply ' + esc(g.short) + ' from what this report already holds…</p><div class="actions" style="justify-content:flex-end"><button class="btn" data-close type="button">Cancel</button></div>');
    flush().catch(function () {}).then(function () { bg({ mode: 'esgGovFill', esg: V.id }, function (r) { if (V.e !== ent) return; G0.ep = r.ep; show(r.themes || {}); }, function (e) { if (M.closeModal) M.closeModal(); fail(e); }); });
    function show(T) {
      var TH = SC.govThemes || [], reg = ent.govreg || {}, ks = TH.filter(function (t) { return T[t[0]]; });
      M.modal('<h2>✨ ' + esc(g.short) + ' register</h2><p class="muted" style="margin:4px 0 10px">Check each draft. Only empty themes are filled; what you wrote stays. “[to confirm: …]” marks what your data does not show yet.</p><div style="max-height:58vh;overflow:auto">' +
        ks.map(function (t) { var x = T[t[0]], cur = reg[t[0]] || {}, keep = !!(cur.how || cur.st);
          return '<div class="card" style="margin:0 0 10px;padding:10px 12px"><label class="cr-chk" style="margin:0 0 6px"><input type="checkbox" data-gfk="' + t[0] + '"' + (keep ? '' : ' checked') + '> <b>' + esc(t[1]) + '</b>' + (keep ? ' <small class="muted">(already recorded: kept unless ticked)</small>' : '') + '</label><p style="margin:2px 0;font-size:13px"><b>' + esc(x.st || 'Status for you to set') + '</b></p><p style="margin:2px 0;font-size:13.5px">' + esc(x.how) + '</p>' + (x.ev ? '<p class="muted" style="margin:2px 0;font-size:12.5px">Evidence: ' + esc(x.ev) + '</p>' : '') + '</div>'; }).join('') +
        '</div><div class="actions" style="justify-content:flex-end"><button class="btn" data-close type="button">Cancel</button><button class="btn btn-gold" id="gfGo" type="button">Use the ticked drafts</button></div>');
      $('#gfGo').onclick = function () { if (V.e !== ent) return; var n = 0; ent.govreg = ent.govreg || {};
        document.querySelectorAll('[data-gfk]:checked').forEach(function (cb) { var k = cb.getAttribute('data-gfk'), x = T[k]; ent.govreg[k] = { st: x.st || '', how: x.how || '', ev: x.ev || '', ai: 1 }; n++; });
        if (M.closeModal) M.closeModal(); if (G0.ep) api('esgLearnFeedback', { ep: G0.ep, took: n, of: ks.length }).catch(function () {}); if (!n) return toast('Nothing to fill');
        touch('govreg'); body(); toast('✨ Drafted ' + pl(n, 'theme') + ': check each one and set its status'); };
    }
  }
  function body() {
    var t = V.tab, b = $('#esgBody');
    if (t === 'overview') b.innerHTML = overview();
    else if (t === 'standards') { b.innerHTML = '<div class="card cw-card" id="cwBox" style="margin-bottom:14px"><p class="muted" style="margin:0">Loading the crosswalk…</p></div><div class="card cw-card" id="lrBox" style="margin-bottom:14px">' + lawCard() + '</div>' + standardsTab(); crosswalk(); lawWire(); }
    else if (t === 'material') b.innerHTML = materialTab();
    else if (t === 'achieve') { b.innerHTML = achieveTab(); if (!PROG[V.e.id]) loadProg(V.e.id).then(function () { if (V.tab === 'achieve') { var y = scrollY; body(); scrollTo(0, y); } }); }
    else if (t === 'avoid') b.innerHTML = avoidTab();
    else if (t === 'credits') b.innerHTML = creditsTab();
    else if (t === 'pricing') b.innerHTML = pricingTab();
    else if (t === 'statement' || t === 'report') b.innerHTML = docTab(t);
    else if (t === 'records') b.innerHTML = recordsTab();
    else if (CTL[t]) b.innerHTML = '<div id="esgCtl"><div class="empty">Loading…</div></div>';
    else if (t === 'ask') b.innerHTML = '<div id="esgAskBox"></div>';
    else if (t === 'org') b.innerHTML = formTab(t) + brandCard();
    else if (t === 'board') b.innerHTML = formTab(t) + govCard();
    else if (t === 'policies') b.innerHTML = M.policies ? M.policies.box() : '<div class="empty">Reload the page to see the policies.</div>';
    else b.innerHTML = formTab(t);
    wire(b); if (t === 'board') wireGov(b); if (t === 'policies') wirePol(b); if (t === 'statement' || t === 'report') { wireTeach(t); wireNesy(t); }
    if (M.esgNotes && M.esgNotes.fields) M.esgNotes.fields();   // 🗒 the field note buttons after every redraw
    if (t === 'ask') { if (M.esgAsk) M.esgAsk.show($('#esgAskBox'), V.id); else $('#esgAskBox').innerHTML = '<div class="empty">Reload the page to open Ask AI.</div>'; }
    if (CTL[t]) { if (M.esgCtl) M.esgCtl.show(CTL[t], $('#esgCtl'), V.id, V.e); else $('#esgCtl').innerHTML = '<div class="empty">Reload the page to open this register.</div>'; }
  }
  // after a save: the tiles and the live results change, the fields being typed in stay as they are
  function refresh() { onlyRefresh(); var jr = $('#esgJur'); if (jr && SC) jr.innerHTML = jurHtml(); var bs = $('#esgBillSum'); if (bs) { bs.innerHTML = billSum(); wireUse(); } if (V.tab === 'standards' && !document.activeElement.matches('input:not([type=checkbox]),select,textarea')) { var y = scrollY; body(); scrollTo(0, y); } var T = $('#esgTiles'); if (T) T.innerHTML = tilesHtml(); var r = $('#esgRes'); if (r) r.innerHTML = results(V.tab); var x = $('#esgLive'); if (x) x.innerHTML = live(V.tab); }

  /* ---------- 💾 saving: a short pause after typing, then the changed sections; each report keeps its own queue ---------- */
  var Q = {};   // report id → { ent, parts, saving, timer, failed }
  var q = function (id) { return (Q[id] = Q[id] || { parts: {}, saving: null }); };
  function say(t, retry) { var s = $('#esgSaved'); if (!s) return; s.innerHTML = esc(t) + (retry ? ' <button type="button" class="btn btn-sm" id="esgRetry">Retry</button>' : ''); var r = $('#esgRetry'); if (r) r.onclick = function () { saveNow(V.id).catch(fail); }; }
  function touch(part) { var id = V.id, S = q(id); S.ent = V.e; S.parts[part] = 1; say('Editing…'); clearTimeout(S.timer); S.timer = setTimeout(function () { saveNow(id).catch(function (e) { if (!e.shown) fail(e); }); }, 800); }
  // resolves once every edit queued for this report (including those typed while it saved) is on the server
  function saveNow(id) {
    var S = Q[id]; if (!S) return Promise.resolve();
    clearTimeout(S.timer);
    if (S.saving) return S.saving.then(function () { return saveNow(id); });
    var keys = Object.keys(S.parts); if (!keys.length) return Promise.resolve();
    S.parts = {}; var ent = S.ent, patch = {}; keys.forEach(function (k) { patch[k] = ent[k]; });
    if (V.e === ent) say('Saving…');
    var src = S.source; S.source = '';
    S.saving = api('esgSave', { id: id, rev: ent.rev, patch: patch, source: src || undefined }).then(function (d) {
      keys.forEach(function (k) { if (!S.parts[k]) ent[k] = d.entity[k]; });   // keep anything typed while it saved
      delete PROG[id]; if (V.e === ent && V.tab === 'achieve') loadProg(id).then(function () { var L0 = $('#esgLive'); if (L0 && V.tab === 'achieve' && V.e === ent) L0.innerHTML = progSummary(); });   // progress follows every save
      ent.rev = d.entity.rev; ent.log = d.entity.log; if (!S.parts.std && JSON.stringify(ent.std) !== JSON.stringify(d.entity.std)) { ent.std = d.entity.std; var gcN = govOf(d.entity); if (V.e === ent && gcN && keys.indexOf('org') >= 0 && (d.entity.std || []).indexOf(gcN.id) >= 0) setTimeout(function () { toast('⚖️ ' + gcN.short + ' ticked: the governance code of ' + ((d.entity.org || {}).country || 'the main country')); }, 2500); if (V.e === ent && (d.entity.std || []).indexOf('NSRF') >= 0 && keys.indexOf('org') >= 0) toast('🇲🇾 NSRF ticked: the main country of operation is Malaysia'); } if (!S.parts.bills) ent.bills = d.entity.bills; if (!S.parts.efsrc) ent.efsrc = d.entity.efsrc; ent.updated = d.entity.updated; ent.docs = d.entity.docs; ent.insights = d.entity.insights;
      if (V.e === ent) { V.calc = d.calc; if (d.cover) V.cover = d.cover; say('✓ Saved'); refresh(); }
      S.saving = null; return Object.keys(S.parts).length ? saveNow(id) : null;
    }, function (e) {
      S.saving = null; keys.forEach(function (k) { S.parts[k] = 1; });   // keep the failed edits so they can be saved again
      if (/data is locked/i.test(e.message || '') && V.e === ent) { S.parts = {}; toast(e.message); e.shown = true; load(id).then(draw); throw e; }
      if (/changed this report/i.test(e.message || '') && V.e === ent) { S.parts = {}; toast(e.message); e.shown = true; load(id).then(draw); throw e; }
      if (V.e === ent) say('⚠ Not saved', true); throw e;
    });
    return S.saving;
  }
  function flush() { return V.id ? saveNow(V.id) : Promise.resolve(); }

  /* ---------- 🧾 the data tabs (made from the schema the server checks against) ---------- */
  var isF = function (k) { return /^f[A-Z]/.test(k); };
  function defOf(sec, k) {
    if (sec === 'scope3') return SC.s3[k];
    var set = SC.factorSets[(V.e.carbon || {}).fset] || SC.factorSets.IPCC, m = { fDiesel: 'diesel', fPetrol: 'petrol', fJet: 'jet', fLpg: 'lpg', fGas: 'gas', fElec: 'elec' };
    return m[k] ? set[m[k]] : k === 'refGwp' ? 1924 : '';
  }
  // the industry list, grouped by sector (131 industries in 14 groups)
  function indOpts(v) { var G0 = SC.industryGroups || [['Industries', (SC.sections[0].fields.filter(function (f) { return f[0] === 'industry'; })[0] || [])[3] || []]];
    return G0.map(function (g0) { return '<optgroup label="' + esc(g0[0]) + '">' + g0[1].map(function (x) { return '<option' + (x === v ? ' selected' : '') + '>' + esc(x) + '</option>'; }).join('') + '</optgroup>'; }).join(''); }
  // 🌍 the country list: type three letters and the matches appear
  function countryList() { return document.getElementById('esgCountryList') ? '' : '<datalist id="esgCountryList">' + (SC.countries || []).map(function (c) { return '<option value="' + esc(c[0]) + '">' + esc(c[2]) + '</option>'; }).join('') + '</datalist>'; }
  var CTY_ALIAS = { uk: 'GB', usa: 'US', us: 'US', uae: 'AE', ksa: 'SA' };   // the same short names the server accepts (countries.mjs)
  var ctyOf = function (n, codes) { var raw = String(n || '').trim(); n = raw.toLowerCase(); var code = !codes ? '' : (Object.prototype.hasOwnProperty.call(CTY_ALIAS, n) && raw === raw.toUpperCase() ? CTY_ALIAS[n] : /^[A-Z]{2}$/.test(raw) ? raw : '').toUpperCase();   /* codes only in capitals (AU, UK), so typing "ma…" never jumps to Morocco */ return (SC.countries || []).filter(function (c) { return c[0].toLowerCase() === n || (code && String(c[1] || '').toUpperCase() === code); })[0] || null; };
  var stdFor = function (c) { if (!c) return []; var own = (SC.countryStd || {})[c[1]] || [], L = own.concat((SC.ownIssb || []).indexOf(c[1]) >= 0 ? [] : ['IFRS_S1', 'IFRS_S2']).concat(SC.globalStd || []); return L.filter(function (x, i) { return L.indexOf(x) === i && SC.std[x]; }); };
  // the country chosen: its currency, its usual standards (those of the previous country come off) and its emission factor set
  function applyCountry(prev, now) {
    var c = ctyOf(now); if (!c) return; var o = V.e.org = V.e.org || {}, said = [];
    if (o.currency !== c[2]) { o.currency = c[2]; var cs = $('#ef-org-currency'); if (cs) cs.value = c[2]; touch('org'); said.push('currency ' + c[2]); }
    var pc = ctyOf(prev), old = stdFor(pc), add = stdFor(c), cur = (V.e.std || []).filter(function (x) { return old.indexOf(x) < 0 || add.indexOf(x) >= 0; });
    var nw = add.filter(function (x) { return cur.indexOf(x) < 0; }); if (nw.length || cur.length !== (V.e.std || []).length) { V.e.std = cur.concat(nw); touch('std'); if (nw.length) said.push('standards ' + nw.map(stdShort).join(', ')); }
    var fs = (SC.countryFset || {})[c[0]], cb = V.e.carbon = V.e.carbon || {}; if (fs && SC.factorSets[fs] && (!cb.fset || cb.fset === ((SC.countryFset || {})[pc && pc[0]]) || cb.fset === 'IPCC')) { var oldSet = SC.factorSets[cb.fset] || null; cb.fset = fs; var set = SC.factorSets[fs], m = { fDiesel: 'diesel', fPetrol: 'petrol', fJet: 'jet', fLpg: 'lpg', fGas: 'gas', fElec: 'elec' }, kept = 0; V.e.efsrc = Object.assign({}, V.e.efsrc);
      // only factors still on the old set's values (or blank) change; a factor typed or chosen from the library stays, with its source
      Object.keys(m).forEach(function (fk) { var src = V.e.efsrc['carbon.' + fk], v0 = cb[fk], own = v0 != null && v0 !== '' && !(src && /^Factor set: /.test(src.label || '')) && !(oldSet && Number(v0) === Number(oldSet[m[fk]])); if (own) { kept++; return; } cb[fk] = set[m[fk]]; V.e.efsrc['carbon.' + fk] = { id: '', label: 'Factor set: ' + set.label, value: set[m[fk]] }; });
      touch('carbon'); touch('efsrc'); said.push('emission factors ' + set.label.split(':')[0] + (kept ? ' (' + kept + ' of your own kept)' : '')); }
    if (said.length) M.toast('For ' + c[0] + ': ' + said.join(' · '));
  }
  // the industry chosen: its usual material topics get starting ratings, if nothing is rated yet
  function sectorStart(ind) { var L = (SC.sectorTopics || {})[ind] || [], o = {}; L.forEach(function (k, i) { o[k] = i < 3 ? { imp: 4, fin: 3 } : i < 6 ? { imp: 3, fin: 3 } : { imp: 3, fin: 2 }; }); return o; }
  function applyIndustry(ind, force) {
    var mat = V.e.mat = V.e.mat || {}, any = Object.keys(mat).some(function (k) { return mat[k].imp || mat[k].fin; }), st = sectorStart(ind), n = 0;
    if (any && !force) { M.toast('Material topics for ' + ind + ' are marked ⭐ in Material topics; your ratings are kept.'); return; }
    Object.keys(st).forEach(function (k) { var m = mat[k] = mat[k] || {}; if (!m.imp && !m.fin) { m.imp = st[k].imp; m.fin = st[k].fin; n++; } }); if (n) { touch('mat'); M.toast(n + ' material topics usual for ' + ind + ' given starting ratings: review them in Material topics.'); }
  }
  // 🌏 fields that belong to one country's rules: shown only where they apply (and hidden again if the country changes)
  var isMYe = function (e) { var c = ctyOf(((e || {}).org || {}).country, true); return (c && c[1] === 'MY') || ((e || {}).std || []).indexOf('NSRF') >= 0; };
  // 🇪🇺 the EU Taxonomy fields: when the main country or the entities and sites are in the EU/EEA (the same test as the server's euOf)
  var isEUe = function (e) { var o = (e && e.org) || {}, L = SC.euIso || [], c = ctyOf(o.country, true); if (c && L.indexOf(c[1]) >= 0) return true;
    var t = ' ' + String(o.entities || '').toLowerCase() + ' '; return (SC.countries || []).some(function (x) { return L.indexOf(x[1]) >= 0 && new RegExp('[^a-z]' + x[0].toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '[^a-z]').test(t); }) || (SC.euCities || []).some(function (w) { return t.indexOf(' ' + w) >= 0 || t.indexOf('(' + w) >= 0 || t.indexOf(',' + w) >= 0; }); };
  var ONLY = { 'org.nsrfGroup': isMYe, 'org.nsrfRelief': isMYe };
  var isAUe = function (e) { var c = ctyOf(((e || {}).org || {}).country, true); return (c && c[1] === 'AU') || ((e || {}).std || []).indexOf('AASB_S2') >= 0; };
  ['auEntity', 'auAssets', 'auNger', 'auAum', 'auGroup', 'auDirectors', 'auDeclResolution', 'auDeclDate', 'auDeclStatus'].forEach(function (k) { ONLY['org.' + k] = isAUe; });
  ONLY['org.auAum'] = function (e) { return isAUe(e) && /Registered scheme/.test(((e || {}).org || {}).auEntity || ''); };
  var auG3 = function (e) { return isAUe(e) && ((((V.calc || {}).asrs) || {}).group === 3); };
  ONLY['org.auNoMaterial'] = auG3; ONLY['org.auNoMaterialWhy'] = function (e) { return auG3(e) && /^Yes/.test(((e || {}).org || {}).auNoMaterial || ''); };
  ['euTaxTurnElig', 'euTaxTurnAlign', 'euTaxCapex', 'euTaxCapexElig', 'euTaxCapexAlign', 'euTaxOpex', 'euTaxOpexMat', 'euTaxOpexElig', 'euTaxOpexAlign', 'euTaxThreshold', 'euTaxActs', 'euTaxNote'].forEach(function (k) { ONLY['org.' + k] = isEUe; });
  var evOn = function (e) { return ((e && e.certs) || {}).ecovadis !== 'Not applicable'; };   // EcoVadis not applicable: its score and scorecard date are hidden
  ONLY['certs.ecovadisScore'] = evOn; ONLY['certs.ecovadisDate'] = evOn;
  ONLY['carbon.fromVault'] = function () { return !!V.vaultFill; };   // shown once the vault has months for this report's period
  // ⇩ the Scope 1 and 2 card while its inputs come from Data by month: what came, how many months, and each country's electricity
  function vaultBanner() { var f = V.vaultFill; if (!f) return '';
    var lab = { elec: 'Electricity', green: 'Renewable bought', solarExport: 'Solar exported', diesel: 'Diesel', petrol: 'Petrol', jet: 'Jet fuel', lpg: 'LPG', gas: 'Natural gas', refrig: 'Refrigerant' }, full = Object.keys(f.have).every(function (k) { return k === 'carbon.solarExport' || f.have[k] >= f.months; });
    if (!f.on) return '<div class="esg-vf off">⇩ Data by month has figures for this period (' + esc(f.name) + '). The inputs below are typed on this card: choose <b>Data by month</b> in “Scope 1 and 2 inputs from” to use them.</div>';
    return '<div class="esg-vf' + (full ? '' : ' part') + '">⇩ <b>From Data by month</b> (<a href="#svault/' + esc(f.key) + '/data">' + esc(f.name) + '</a>): ' + Object.keys(f.have).map(function (k) { return esc(lab[k.split('.')[1]] || k) + ' ' + f.have[k] + '/' + f.months + ' months'; }).join(' · ') +
      (Object.keys(f.byCountry || {}).length ? '<br>Electricity by country: ' + Object.keys(f.byCountry).map(function (c) { var o = f.byCountry[c]; return esc(c) + ' ' + nf(o.elec, 2) + ' MWh' + (o.green ? ' (' + nf(o.green, 2) + ' renewable)' : ''); }).join(' · ') : '') +
      (full ? '' : '<br><b>Some months are still missing</b>: the totals cover only the months gathered. Add the missing bills, or choose “Typed on this card” to type the year’s figures.') + '</div>'; }
  // 🇦🇺 Australia: the group Champ works out (and why), what is missing, the two scenarios, the reliefs, and the directors' declaration
  function auBanner() { var A = (V.calc || {}).asrs; if (!A) return ''; var C = A.classified || {}, sc = A.scenarios || {}, dec = A.declaration || {};
    var head = A.group ? 'Group ' + A.group : 'Not in scope';
    return '<div class="esg-vf" style="border-color:#93c5fd;background:#eff6ff">🇦🇺 <b>Australian climate reporting: ' + esc(head) + '</b>' + (A.chosen && !/^Auto/.test(A.chosen) ? ' (chosen; Champ\'s reading: ' + esc(C.label) + ')' : '') + (C.from ? ' · ' + esc(C.from) + (C.inForce ? '' : ' (not yet for this period)') : '') +
      '<br>' + esc((C.why || []).join(' ')) + ((C.missing || []).length ? '<br><b>To confirm the group, add:</b> ' + esc(C.missing.join(', ')) : '') + ((C.notes || []).length ? '<br><span class="muted">' + esc(C.notes.join(' ')) + '</span>' : '') +
      (A.noMaterial && A.noMaterial.statement ? '<br>✓ <b>Group 3 statement of no material climate risks (s296B)</b>: the reports will carry it instead of the full climate statements.' : A.noMaterial && A.noMaterial.error ? '<br>⚠ ' + esc(A.noMaterial.error) : '') +
      (A.noMaterial && A.noMaterial.statement || !A.group ? '' : '<br>' + (sc.ok ? '✓ Scenarios: ' + esc(sc.low.t + '°C and ' + sc.high.t + '°C') + ' recorded.' : A.blocking ? '⛔ <b>Reports are on hold:</b> ' + esc(A.blocking) : '⚠ Before the first in-scope year (from ' + esc(A.groupFrom || '') + '), record two scenarios: one at 1.5°C and one at 2.5°C or more.')) +
      ((A.reliefs || []).length ? '<br><b>First years:</b> ' + A.reliefs.filter(function (r) { return r.applies; }).map(function (r) { return '<span title="' + esc(r.text) + '">' + esc(r.name) + '</span>'; }).join(' · ') : '') +
      '<details style="margin-top:6px"><summary><b>' + esc(dec.title || 'Directors\' declaration') + '</b> · ' + esc(dec.status || 'Not started') + (dec.modified ? ' · modified (first three years)' : '') + '</summary><p style="margin:6px 0">' + esc(dec.body || '') + '</p><p style="margin:0 0 4px">' + esc(dec.after || '') + '</p>' +
        ((dec.signed || []).length ? '<p style="margin:0">Signed: ' + esc(dec.signed.join(', ')) + (dec.date ? ', ' + esc(dec.date) : '') + '</p>' : '') + '<p class="muted" style="margin:4px 0 0;font-size:12px">' + esc(dec.note || '') + ' It is added to the end of the report and statement.</p></details></div>'; }
  // ⚖️ what this company has to do here (country and size): a coloured label with the reason
  function needBadge(n, kind) { if (!n) return ''; var lv = n.level, txt = { required: 'Required', recommended: 'Recommended', optional: 'Optional', quantified: 'Required: quantified', qualitative: 'Required: qualitative is acceptable', 'not-needed': 'Not needed' }[lv] || lv,
      col = /^(required|quantified)$/.test(lv) ? '#fee2e2;color:#991b1b' : /^(recommended|qualitative)$/.test(lv) ? '#fef3c7;color:#92400e' : '#f1f5f9;color:#475569';
    return '<span class="pill" data-need="' + kind + '" data-level="' + esc(lv) + '" title="' + esc(n.why) + '" style="background:' + col + ';font-weight:600;font-size:11.5px;padding:2px 8px;border-radius:999px;margin-left:6px">' + esc(txt) + '</span>'; }
  function needLine(n) { return n ? '<p class="muted" style="margin:4px 0 0;font-size:12px">' + esc(n.why) + '</p>' : ''; }
  // 🔒📦 assurance: lock the signed-off data, and one ZIP of everything the auditor asks for
  var LOCK_OPEN = ['org.auDeclStatus', 'org.auDeclDate', 'org.auDirectors', 'org.auDeclResolution', 'org.assureStatus', 'org.assurer'];
  function dmy(t) { return new Date(t).toLocaleDateString('en-AU', { day: 'numeric', month: 'short', year: 'numeric' }); }
  function assureCard() { var e = V.e, L = e.lock, P = (e.packs || []).slice(-3).reverse(), me = M.me || {}, dec = ((V.calc || {}).asrs || {}).declaration || {}, need = ((V.calc || {}).needs || {}).assurance;
    if (need && need.level === 'optional' && !L && !P.length) return '<details class="esg-vf" id="esgAssure" style="background:#fafafa"><summary style="cursor:pointer">🔒📦 <b>Assurance tools</b>' + needBadge(need, 'assurance') + ' <span class="muted" style="font-size:12px">lock signed-off data, evidence pack for an auditor</span></summary>' + needLine(need) + assureInner(e, L, P, me, dec) + '</details>';
    return '<div class="esg-vf" id="esgAssure" data-x="1" style="border-color:' + (L ? '#86efac;background:#f0fdf4' : '#e5e7eb;background:#fafafa') + '">' + '<div style="margin-bottom:4px"><b>🔒📦 Assurance</b>' + needBadge(need, 'assurance') + '</div>' + needLine(need) + assureInner(e, L, P, me, dec) + '</div>'; }
  function assureInner(e, L, P, me, dec) {
    return '<div style="margin-top:6px">' + (L
        ? '🔒 <b>Data locked</b> on ' + esc(dmy(L.at)) + ' by ' + esc(L.by) + '. The figures cannot change; the declaration\'s own fields stay open. Fingerprint <code title="SHA-256 of the signed-off data">' + esc(String(L.hash).slice(0, 16)) + '…</code>'
        : '🔓 <b>Data open.</b> Once the figures are signed off, lock them so they cannot change after the auditor has them.' + (/sign/i.test(dec.status || '') ? ' <b>The declaration is signed: lock the data now.</b>' : '')) +
      '<div class="row" style="margin-top:6px;gap:6px;flex-wrap:wrap">' + (L ? (me.owner ? '<button class="btn btn-sm" type="button" data-unlock="1">🔓 Unlock (with a reason)</button>' : '') : '<button class="btn btn-sm btn-gold" type="button" data-lock="1">🔒 Lock signed-off data</button>') +
      '<button class="btn btn-sm" type="button" data-pack="1"' + (V.packing === e.id ? ' disabled' : '') + '>' + (V.packing === e.id ? '⏳ Building the pack…' : '📦 Evidence pack for the auditor') + '</button></div>' +
      (P.length ? '<p class="muted" style="margin:6px 0 0;font-size:12px">Packs made: ' + P.map(function (p) { return '<a href="#" data-packkey="' + esc(p.key) + '">' + esc(dmy(p.at)) + ' (' + Math.max(1, Math.round(p.size / 1024)) + ' KB' + (p.locked ? ', locked data' : '') + ')</a>'; }).join(' · ') + '</p>' : '') +
      ((e.lockHistory || []).length ? '<p class="muted" style="margin:4px 0 0;font-size:12px">Unlocked before: ' + e.lockHistory.slice(-2).map(function (h) { return esc(dmy(h.unlockedAt) + ' by ' + h.unlockedBy + ': ' + h.reason); }).join(' · ') + '</p>' : '') + '</div>'; }
  function lockWire(b) { var e = V.e; if (!e) return;
    if (e.lock) b.querySelectorAll('[data-s][data-k]').forEach(function (x) { if (LOCK_OPEN.indexOf(x.getAttribute('data-s') + '.' + x.getAttribute('data-k')) < 0) { x.disabled = true; x.title = 'Locked after sign-off'; } });
    var after = function (d) { if (V.e && d.entity && V.e.id === d.entity.id) { V.e = d.entity; V.calc = d.calc; draw(); } };
    b.querySelectorAll('[data-lock]').forEach(function (x) { x.onclick = function () { if (!confirm('Lock the signed-off data? Nobody can change the figures until the super user unlocks them with a reason, and the auditor sees that in the trail.')) return; flush().then(function () { return api('esgLock', { id: V.id }); }).then(function (d) { toast('🔒 Data locked'); after(d); }, fail); }; });
    b.querySelectorAll('[data-unlock]').forEach(function (x) { x.onclick = function () { var r = prompt('Why must the signed-off data change? (The auditor will see this.)'); if (!r) return; api('esgUnlock', { id: V.id, reason: r }).then(function (d) { toast('🔓 Unlocked'); after(d); }, fail); }; });
    b.querySelectorAll('[data-pack]').forEach(function (x) { x.onclick = function () { var id = V.id; V.packing = id; draw(); flush().then(function () {
      bg({ mode: 'esgPack', eid: id }, function (r) { V.packing = null; if (V.e && V.e.id === id) { V.e.packs = (V.e.packs || []).concat([{ at: Date.now(), key: r.key, size: r.size, locked: r.locked }]); draw(); }
        toast('📦 ' + r.files + ' files, ' + r.evidence + ' evidence file' + (r.evidence === 1 ? '' : 's') + (r.locked ? '' : '. The data is not locked yet.')); getPack(id, r); }, function (err) { V.packing = null; draw(); fail(err); }); }); }; });
    b.querySelectorAll('[data-packkey]').forEach(function (x) { x.onclick = function (ev) { ev.preventDefault(); var id = V.id; api('esgPackLink', { id: id, key: x.getAttribute('data-packkey') }).then(function (r) { getPack(id, r); }, fail); }; }); }
  function getPack(id, r) { var a = document.createElement('a'); if (r.url) a.href = r.url; else if (r.file) { var bin = atob(r.file), u = new Uint8Array(bin.length); for (var i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); a.href = URL.createObjectURL(new Blob([u], { type: 'application/zip' })); a.download = r.name || 'assurance pack.zip'; } else return; document.body.appendChild(a); a.click(); a.remove(); }
  M.esgAssureCard = assureCard;
  // 🌡️ quantified scenario analysis: the register (name, family, warming, source, assumptions by year) and what each scenario costs the business
  function money(v) { return v == null ? '–' : (Math.round(v * 10) / 10).toFixed(1); }
  function scenDraft() { var A = (V.calc || {}).scen, R = (V.e.scen || {}).list || [];
    var list = R.length ? JSON.parse(JSON.stringify(R)) : A ? A.list.map(function (s) { return { name: s.name, family: s.family, temp: s.temp, source: s.source, coverage: s.coverage, years: s.years.map(function (y) { return y.a; }) }; }) : [];
    return { list: list, base: JSON.parse(JSON.stringify((V.e.scen || {}).base || {})) }; }
  // 🌏 entities listed in another country: each gets its own grid factor (an Australian state, Sabah or Sarawak from the library), once its electricity is on its own line
  function gridCard() { var G = (((V.calc || {}).em || {}).entityGrid) || []; if (!G.length) return '';
    var fs = (SC.factorSets || {})[(V.e.carbon || {}).fset] || {}, main = (V.e.org || {}).country || 'the main country', miss = G.filter(function (g) { return !g.has; });
    return '<div class="esg-vf" id="esgGrid" style="border-color:' + (miss.length ? '#fcd34d;background:#fffbeb' : '#86efac;background:#f0fdf4') + '">🌏 <b>Entities in other countries</b> (from “Entities and sites included”)' +
      G.map(function (g, i) { return '<div style="margin-top:6px">' + (g.has ? '✅ <b>' + esc(g.country) + '</b>: ' + esc(String(g.mwh)) + ' MWh on its own line, at its own grid factor (' + esc(g.label) + ')'
        : '⚠️ <b>' + esc(g.country) + '</b> is listed, but its electricity is counted at ' + esc(main) + '\'s factor (' + esc(fs.label || 'the main set') + '). Add its use and Champ applies ' + esc(g.country) + '\'s factor (' + esc(String(g.factor)) + ' kgCO2e/kWh, ' + esc(g.label) + '; a city or state gets its own, e.g. Sydney, NSW: 0.64):' +
          '<div class="row" style="gap:6px;margin-top:4px;flex-wrap:wrap"><input data-gp="' + i + '" value="' + esc(g.place) + '" placeholder="Place, e.g. Sydney, NSW" style="max-width:220px"><input data-gm="' + i + '" type="number" min="0" step="any" placeholder="MWh in the year" style="max-width:150px"><input data-gg="' + i + '" type="number" min="0" step="any" placeholder="of which renewable MWh" style="max-width:190px"><button class="btn btn-sm btn-gold" type="button" data-gadd="' + i + '">Add its electricity</button></div>') + '</div>'; }).join('') +
      (miss.length ? '<div class="muted" style="font-size:12px;margin-top:6px">Its MWh are taken out of “Electricity bought”, which stays the total for every site. The line goes into “Electricity bought in other countries” below.</div>' : '') + '</div>'; }
  function gridWire(b) { b.querySelectorAll('[data-gadd]').forEach(function (btn) { btn.onclick = function () { var i = btn.getAttribute('data-gadd'), v = function (k) { var x = b.querySelector('[data-' + k + '="' + i + '"]'); return x ? x.value.trim() : ''; };
    var place = v('gp').replace(/[·|;\t]/g, ' '), mwh = v('gm'), gr = v('gg') || '0'; if (!place || !(+mwh > 0)) { toast('Type the place and its MWh for the year.', true); return; }
    var cb = V.e.carbon = V.e.carbon || {}; cb.elecOther = (cb.elecOther ? String(cb.elecOther).replace(/\s+$/, '') + '\n' : '') + place + ' · ' + mwh + ' · ' + gr;
    var f = b.querySelector('#ef-carbon-elecOther'); if (f) f.value = cb.elecOther; touch('carbon'); flush().then(function () { draw(); toast('Added: ' + place + ' at its own grid factor.'); }); }; }); }
  function scenCard() {
    var A = (V.calc || {}).scen, AU = (V.calc || {}).asrs, nm = AU && AU.noMaterial && AU.noMaterial.statement, cur = ((V.e.org || {}).currency || '$');
    if (nm) return '<div class="esg-vf" id="esgScen" style="background:#fafafa">🌡️ <b>Scenario analysis</b> is not needed: this report relies on the Group 3 statement of no material climate risks (s296B).</div>';
    var need = ((V.calc || {}).needs || {}).scenario;
    if (need && need.level === 'optional' && !A && !V.scenEdit) return '<details class="esg-vf" id="esgScen" style="background:#fafafa"><summary style="cursor:pointer">🌡️ <b>Scenario analysis</b>' + needBadge(need, 'scenario') + '</summary>' + needLine(need) + '<div class="row" style="margin-top:6px"><button class="btn btn-sm" type="button" data-scenedit="1">✏️ Add scenarios anyway</button></div></details>';
    var h = '<div class="esg-vf" id="esgScen" style="background:#f8fafc;border-color:#cbd5e1"><div class="row" style="gap:8px;align-items:center"><b style="font-size:15px">🌡️ Scenario analysis</b>' + needBadge(need, 'scenario') + '<span class="muted" style="font-size:12px">What each warming pathway would cost the business each year (' + esc(cur) + ' million, before tax)</span><span class="sp"></span>' +
      (V.scenEdit ? '' : '<button class="btn btn-sm" type="button" data-scenedit="1">✏️ ' + (A ? 'Edit scenarios and assumptions' : 'Add scenarios') + '</button>') + '</div>';
    h += needLine(need) + (need && need.level === 'qualitative' ? '<p class="muted" style="margin:2px 0 0;font-size:12px">A description of how the business holds up under each scenario is enough for now; the figures below make it stronger.</p>' : '');
    if (V.scenEdit) return h + scenEditor() + '</div>';
    if (!A) return h + '<p class="muted" style="margin:6px 0 0">No scenarios yet. Add them here, or name the lower- and higher-warming scenarios above.</p></div>';
    if (A.assumed) h += '<p style="margin:6px 0;font-size:12.5px;background:#fef9c3;padding:6px 8px;border-radius:6px">Using the two scenarios named above with Champ\'s starting assumptions for their families. <b>Edit scenarios</b> to confirm or change the carbon prices, energy prices, physical losses and demand from your source.</p>';
    h += '<div style="overflow:auto"><table class="tbl esg-tbl" style="margin-top:6px;font-size:13px"><thead><tr><th>Scenario</th><th>Family</th><th>Warming</th><th>Source</th>' + (SC.scen ? SC.scen.years : [2030, 2040, 2050]).map(function (y) { return '<th style="text-align:right">' + y + '</th>'; }).join('') + '<th>Rating</th></tr></thead><tbody>' +
      A.list.map(function (s) { return '<tr><td><b>' + esc(s.name) + '</b></td><td>' + esc(String(s.family).replace(/ \(.*\)$/, '')) + '</td><td>' + (s.temp == null ? '–' : esc(s.temp) + '°C') + '</td><td style="font-size:12px">' + esc(s.source || '') + '</td>' +
        s.years.map(function (y) { return '<td style="text-align:right">' + money(y.total) + (y.pct == null ? '' : '<br><small class="muted">' + y.pct + '%</small>') + '</td>'; }).join('') +
        '<td><span class="pill" style="background:' + (/^Resilient/.test(s.rating) ? '#dcfce7' : /Moderately/.test(s.rating) ? '#fef3c7' : /Significantly/.test(s.rating) ? '#fee2e2' : '#f1f5f9') + '">' + esc(s.rating) + '</span></td></tr>'; }).join('') + '</tbody></table></div>';
    return h + '<p style="margin:6px 0 0;font-size:13px">' + esc(A.conclusion) + '</p><p class="muted" style="margin:4px 0 0;font-size:12px">' + esc(A.planNote) + ' ' + esc(A.method) + ' Energy spend now: electricity ' + money(A.base.elecSpend) + 'M, gas and fuel ' + money(A.base.fuelSpend) + 'M.</p></div>';
  }
  function scenEditor() {
    var D = V.scenDraft, P = (SC.scen || {}).presets || [], F = (SC.scen || {}).families || [], Y = (SC.scen || {}).years || [], K = (SC.scen || {}).keys || [], b = D.base || {}, A = (V.calc || {}).scen, B = (A && A.base) || {};
    var inp = function (attr, v, w, ph) { return '<input class="inp" ' + attr + ' value="' + esc(v == null ? '' : v) + '" placeholder="' + esc(ph == null ? '' : ph) + '" style="width:' + (w || 80) + 'px;padding:4px 6px">'; };
    var h = '<p class="muted" style="font-size:12.5px;margin:6px 0">Pick a recognised scenario to fill its family, warming, source and Champ\'s starting assumptions, then replace the assumptions with the figures from your source. Australia needs one at 1.5°C and one at 2.5°C or more.</p>';
    D.list.forEach(function (s, i) {
      h += '<div style="border:1px solid #e2e8f0;border-radius:8px;padding:8px;margin:8px 0;background:#fff"><div class="row" style="gap:6px;flex-wrap:wrap;align-items:center"><select class="inp" data-scpre="' + i + '" style="width:auto;max-width:230px;padding:4px"><option value="">Recognised scenarios…</option>' + P.map(function (p) { return '<option>' + esc(p[0]) + '</option>'; }).join('') + '</select>' +
        inp('data-sc="' + i + '.name"', s.name, 250, 'Scenario name') + '<select class="inp" data-sc="' + i + '.family" style="width:auto;padding:4px">' + F.map(function (f) { return '<option' + (f === s.family ? ' selected' : '') + '>' + esc(f) + '</option>'; }).join('') + '</select>' +
        '<label style="font-size:12px">Warming ' + inp('data-sc="' + i + '.temp"', s.temp, 54) + ' °C</label><span class="sp"></span><button class="btn btn-sm" type="button" data-scdel="' + i + '">Remove</button></div>' +
        '<div class="row" style="gap:6px;margin-top:6px;flex-wrap:wrap"><label style="font-size:12px">Source ' + inp('data-sc="' + i + '.source"', s.source, 330) + '</label><label style="font-size:12px">Share of Scope 1 the carbon price covers ' + inp('data-sc="' + i + '.coverage"', s.coverage == null ? 100 : s.coverage, 54) + ' %</label></div>' +
        '<table class="tbl esg-tbl" style="margin-top:6px;font-size:12.5px"><thead><tr><th>Assumption</th>' + Y.map(function (y) { return '<th>' + y + '</th>'; }).join('') + '</tr></thead><tbody>' +
        K.map(function (k) { return '<tr><td>' + esc(k[1]) + ' <small class="muted">(' + esc(k[2]) + ')</small></td>' + Y.map(function (y, j) { return '<td>' + inp('data-sa="' + i + '.' + j + '.' + k[0] + '"', ((s.years || [])[j] || {})[k[0]], 70) + '</td>'; }).join('') + '</tr>'; }).join('') + '</tbody></table></div>'; });
    h += (D.list.length < 6 ? '<button class="btn btn-sm" type="button" data-scadd="1">＋ Add a scenario</button>' : '') +
      '<div style="margin-top:10px;font-size:12.5px"><b>The business today</b> <span class="muted">(blank uses Champ\'s figure)</span><div class="row" style="gap:10px;flex-wrap:wrap;margin-top:4px">' +
      '<label>Electricity ' + inp('data-sb="elecTariff"', b.elecTariff, 70, B.elecTariff) + ' $/MWh</label><label>Gas ' + inp('data-sb="gasTariff"', b.gasTariff, 60, B.gasTariff) + ' $/GJ</label><label>Liquid fuel ' + inp('data-sb="fuelPrice"', b.fuelPrice, 60, B.fuelPrice) + ' $/L</label>' +
      '<label>Assets ' + inp('data-sb="assets"', b.assets, 80, B.assets) + ' $M</label><label>Profit margin on lost or won sales ' + inp('data-sb="margin"', b.margin, 50, 30) + ' %</label></div></div>' +
      '<div class="row" style="gap:6px;margin-top:10px"><button class="btn btn-gold btn-sm" type="button" data-scsave="1">Save scenarios</button><button class="btn btn-sm" type="button" data-sccancel="1">Cancel</button></div>';
    return h; }
  function scenRead(b) { var D = V.scenDraft; if (!D) return;
    b.querySelectorAll('[data-sc]').forEach(function (x) { var p = x.getAttribute('data-sc').split('.'), s = D.list[+p[0]]; if (s) s[p[1]] = /^(temp|coverage)$/.test(p[1]) ? (x.value === '' ? null : +x.value) : x.value; });
    b.querySelectorAll('[data-sa]').forEach(function (x) { var p = x.getAttribute('data-sa').split('.'), s = D.list[+p[0]]; if (!s) return; s.years = s.years || []; var r = s.years[+p[1]] = s.years[+p[1]] || { y: (SC.scen.years || [])[+p[1]] }; r[p[2]] = x.value === '' ? null : +x.value; });
    b.querySelectorAll('[data-sb]').forEach(function (x) { D.base[x.getAttribute('data-sb')] = x.value === '' ? null : +x.value; }); }
  function scenWire(b) { if (!b.querySelector('#esgScen')) return; var box = b.querySelector('#esgScen'), redraw = function () { box.outerHTML = scenCard(); scenWire(b); };
    box.querySelectorAll('[data-scenedit]').forEach(function (x) { x.onclick = function () { V.scenDraft = scenDraft(); V.scenEdit = true; redraw(); }; });
    box.querySelectorAll('[data-sccancel]').forEach(function (x) { x.onclick = function () { V.scenEdit = false; V.scenDraft = null; redraw(); }; });
    box.querySelectorAll('[data-scadd]').forEach(function (x) { x.onclick = function () { scenRead(box); V.scenDraft.list.push({ name: '', family: (SC.scen.families || [])[3], temp: null, source: '', coverage: 100, years: (SC.scen.years || []).map(function (y) { return { y: y }; }) }); redraw(); }; });
    box.querySelectorAll('[data-scdel]').forEach(function (x) { x.onclick = function () { scenRead(box); V.scenDraft.list.splice(+x.getAttribute('data-scdel'), 1); redraw(); }; });
    box.querySelectorAll('[data-scpre]').forEach(function (x) { x.onchange = function () { var p = (SC.scen.presets || []).filter(function (q) { return q[0] === x.value; })[0]; if (!p) return; scenRead(box); var i = +x.getAttribute('data-scpre');
      V.scenDraft.list[i] = { name: p[0], family: p[1], temp: p[2], source: p[3], coverage: (V.scenDraft.list[i] || {}).coverage || 100, years: (SC.scen.years || []).map(function (y, j) { var a = JSON.parse(JSON.stringify(p[4][j])); a.y = y; return a; }) }; redraw(); }; });
    box.querySelectorAll('[data-scsave]').forEach(function (x) { x.onclick = function () { scenRead(box); var D = V.scenDraft; D.list = D.list.filter(function (s) { return String(s.name || '').trim(); });
      x.disabled = true; V.e.scen = D; touch('scen'); flush().then(function () { V.scenEdit = false; V.scenDraft = null; toast('🌡️ Scenarios saved'); redraw(); }, function (e) { x.disabled = false; if (!e.shown) fail(e); }); }; }); }
  function vaultLocked(k) { var f = V.vaultFill; return !!(f && f.on && (f.values['carbon.' + k] != null || (k === 'elecOther' && f.elecOther != null))); }
  function onlyRefresh() { document.querySelectorAll('[data-only]').forEach(function (el) { var f = ONLY[el.getAttribute('data-only')]; if (f) el.hidden = !f(V.e); }); }
  function field(sec, f) {
    var k = f[0], label = f[1], t = f[2], opts = f[3], hint = f[4], v = (V.e[sec] || {})[k], unit = typeof opts === 'string' ? opts : t === 'p' ? '%' : '', id = 'ef-' + sec + '-' + k, ctl;
    if (sec === 'climate' && !isAUe(V.e)) { if (k === 'scenLow') hint = 'Usually about 1.5°C: a Paris-aligned scenario'; if (k === 'scenHigh') hint = 'Usually 2.5°C to 3°C or more: current policies'; }   // the 1.5°C and 2.5°C rules are Australia's
    var val = v == null ? '' : String(v);
    if (sec === 'rights' && (k === 'indigPolicy' || k === 'indigPct' || k === 'modernSlavery')) { var cty = ctyOf((V.e.org || {}).country, true) || null;   // ⚖ what applies where the company mainly operates
      if (cty && k !== 'modernSlavery' && (SC.indigenous || []).indexOf(cty[1]) < 0) hint = 'Not usually reported in ' + cty[0] + ': it does not count towards the Social score there, for or against.';
      if (k === 'modernSlavery') { var rsc = ((V.calc || {}).soc || {}).rightsScope; if (rsc && rsc.msNote) hint = rsc.msNote; } }   // the server's reading of the law: the country and the organisation's size
    if (k === 'country' && (V.lastCtyFor !== V.e.id || V.lastCtyRev !== V.e.rev && !document.activeElement.matches('#ef-org-country'))) { V.lastCtyRev = V.e.rev; V.lastCtyFor = V.e.id; V.lastCty = (ctyOf(val) || [])[0] || ''; }   // the country this report started with
    if (k === 'fset') { var grp = {}, order = []; Object.keys(SC.factorSets).forEach(function (x) { var g0 = SC.factorSets[x].group || 'Presets'; if (!grp[g0]) { grp[g0] = []; order.push(g0); } grp[g0].push(x); });
      order = ['Presets'].concat(order.filter(function (g0) { return g0 !== 'Presets'; }).sort());
      ctl = '<select id="' + id + '" data-s="' + sec + '" data-k="' + k + '"><option value="">Choose a factor set (' + Object.keys(SC.factorSets).length + ' sets, ' + (order.length - 1) + ' countries)…</option>' + order.map(function (g0) { return '<optgroup label="' + esc(g0 === 'Presets' ? 'Quick presets' : g0) + '">' + grp[g0].map(function (x) { var lb = SC.factorSets[x].label; if (g0 !== 'Presets') lb = lb.replace(new RegExp('^' + g0.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ',? ?:?'), '').replace(/^\s*:?\s*/, '') || lb; return '<option value="' + x + '"' + (x === v ? ' selected' : '') + '>' + esc(lb) + '</option>'; }).join('') + '</optgroup>'; }).join('') + '</select>'; }
    else if (k === 'country') ctl = '<span class="esg-in"><input id="' + id + '" data-s="' + sec + '" data-k="' + k + '" type="text" list="esgCountryList" autocomplete="off" maxlength="80" placeholder="Type three letters, e.g. Mal" value="' + esc(val) + '"></span>' + countryList();
    else if (t === 'd') { var dv = /^\d{4}-\d{2}-\d{2}$/.test(val) ? val.slice(8, 10) + '/' + val.slice(5, 7) + '/' + val.slice(0, 4) : '';   // 📅 typed and shown as dd/mm/yyyy; stored as yyyy-mm-dd
      ctl = '<span class="esg-in esg-date"><input id="' + id + '" type="text" inputmode="numeric" maxlength="10" placeholder="dd/mm/yyyy" data-dd="' + sec + '.' + k + '" value="' + dv + '" aria-describedby="' + id + '-h"><button type="button" class="esg-cal" data-cal="' + sec + '.' + k + '" aria-label="Pick ' + esc(label) + ' from a calendar">📅</button><input type="date" class="esg-dpick" tabindex="-1" aria-hidden="true" data-s="' + sec + '" data-k="' + k + '" value="' + esc(val) + '"></span>'; }
    else if (k === 'industry') ctl = '<select id="' + id + '" data-search="an industry" data-s="' + sec + '" data-k="' + k + '"><option value="">Choose an industry (' + (SC.industryGroups || []).reduce(function (n, g0) { return n + g0[1].length; }, 0) + ')…</option>' + indOpts(v) + '</select>';
    else if (sec === 'climate' && (k === 'scenLowName' || k === 'scenHighName')) { var lowS = k === 'scenLowName', PR = ((SC.scen || {}).presets || []).filter(function (p) { var au = isAUe(V.e); return lowS ? p[2] <= (au ? 1.5 : 1.9) : p[2] >= (au ? 2.5 : 2.4); }), known = PR.some(function (p) { return p[0] === val; });   // 🌡️ a recognised scenario from a list, never typed
      ctl = '<select id="' + id + '" data-s="' + sec + '" data-k="' + k + '" data-scenpick="' + (lowS ? 'scenLow' : 'scenHigh') + '"><option value="">Choose a ' + (lowS ? (isAUe(V.e) ? '1.5°C' : 'lower-warming') : (isAUe(V.e) ? '2.5°C or warmer' : 'higher-warming')) + ' scenario…</option>' + PR.map(function (p) { return '<option value="' + esc(p[0]) + '" data-t="' + p[2] + '"' + (p[0] === val ? ' selected' : '') + '>' + esc(p[0] + ' (' + String(p[1]).replace(/ \(.*\)$/, '').toLowerCase() + ', about ' + p[2] + '°C)') + '</option>'; }).join('') + (val && !known ? '<option selected value="' + esc(val) + '">' + esc(val) + '</option>' : '') + '</select>'; }
    else if (t === 's' || t === 'y') ctl = '<select id="' + id + '" data-s="' + sec + '" data-k="' + k + '"><option value="">–</option>' + opts.map(function (x) { return '<option' + (x === v ? ' selected' : '') + '>' + esc(x) + '</option>'; }).join('') + '</select>';
    else if (t === 'l') ctl = '<textarea id="' + id + '" rows="4" data-s="' + sec + '" data-k="' + k + '">' + esc(val) + '</textarea>';
    else ctl = '<span class="esg-in"><input id="' + id + '" data-s="' + sec + '" data-k="' + k + '" ' + (t === 'n' || t === 'p' ? 'type="number" step="any" inputmode="decimal"' + (t === 'p' ? ' min="0" max="100"' : '') : t === 'd' ? 'type="date"' : 'type="text" maxlength="200"') +
      ' value="' + esc(val) + '"' + (isF(k) || k === 'refGwp' ? ' placeholder="' + esc(nf(defOf(sec, k), 4).replace(/,/g, '')) + '"' : '') + '>' + (unit ? '<i>' + esc(unit) + '</i>' : '') + '</span>';
    var fk = sec + '.' + k, isEf = isF(k) || k === 'refGwp', src = isEf && (V.e.efsrc || {})[fk];
    if (sec === 'carbon' && (k === 'baseT' || k === 'baseTMkt')) {   // 🧮 the base-year Scope 1 and 2 worked out: this year's when the base year is this year, or the same organisation's report for that year
      var em0 = (V.calc && V.calc.em) || {}, auto = em0.baseAuto && val === '' ? (k === 'baseT' ? (em0.s1t || 0) + (em0.s2loc || 0) : (em0.s1t || 0) + (em0.s2mkt || 0)) : null;
      if (auto != null) ctl = ctl.replace('<input ', '<input placeholder="' + esc(nf(auto, 2).replace(/,/g, '')) + ' (this year)" ');
      ctl = '<span class="esg-efrow">' + ctl + '<button type="button" class="btn btn-sm esg-find" data-basecalc="1" title="Work out the base-year Scope 1 and 2 (location- and market-based)" aria-label="Work out the base-year emissions">🧮</button></span>'; }
    if (isEf) ctl = '<span class="esg-efrow">' + ctl + '<button type="button" class="btn btn-sm esg-find" data-find="' + fk + '" title="Find a factor in the library" aria-label="Find ' + esc(label) + ' in the emission factor library">🔎</button></span>';
    if (sec === 'climate' && k === 'risks') ctl += '<span class="row" style="gap:6px;margin-top:6px"><button type="button" class="btn btn-sm btn-gold" data-climro="1"' + (V.climro === V.id ? ' disabled' : '') + '>' + (V.climro === V.id ? '✨ Writing…' : '✨ Write risks and opportunities with AI') + '</button><small class="muted">From your industry, sites and figures; you choose what to keep.</small></span>';
    var only = ONLY[sec + '.' + k];
    if (sec === 'carbon' && vaultLocked(k)) ctl = ctl.replace(/<(input|textarea)( )/, '<$1 readonly title="From Data by month: change it there, or choose Typed on this card" class="esg-vlock" ');   // ⇩ follows the vault while the link is on
    return '<label class="esg-f' + (t === 'l' ? ' full' : '') + '" for="' + id + '"' + (only ? ' data-only="' + sec + '.' + k + '"' + (only(V.e) ? '' : ' hidden') : '') + '><span>' + esc(label) + helpBtn(sec, k, label) + '</span>' + ctl + (src ? '<small class="esg-efsrc">📚 ' + esc(src.label) + '</small>' : hint ? '<small class="muted">' + esc(hint) + '</small>' : '') + '</label>';
  }
  // ❓ a short answer next to each field; anything longer goes to Ask Champ
  var HELP = {
    'climate.tgtPct': 'How much you plan to cut Scope 1 and 2 emissions, as a percentage of the base year (set in Scope 1 and 2). Science-based targets for 2030 are usually around 42% or more.',
    'climate.tgtYear': 'The year the reduction target must be met, usually 2030.',
    'climate.tgtS3Pct': 'The planned cut in value-chain (Scope 3) emissions from the base year. Needed for a science-based target when Scope 3 is more than 40% of the total.',
    'climate.tgtS3Year': 'The year the Scope 3 target must be met.',
    'climate.netZero': 'The year the organisation aims to reach net zero: cutting emissions by about 90% and removing what is left. Many choose 2040 or 2050.',
    'climate.sbti': 'Whether the targets are checked by the Science Based Targets initiative (SBTi). Validated means SBTi has approved them; Committed means the organisation has signed up and is preparing them.',
    'climate.scenario': 'Whether the organisation has tested how its business holds up under different climate futures (IFRS S2 and AASB S2 require this). Fill in the scenarios below and the Scenario analysis card works out the money.',
    'climate.scenLowName': 'The scenario where the world limits warming to about 1.5°C: strong climate policies, high carbon prices, fast change in energy. Australia requires one. Pick from the list: NGFS Net Zero 2050 is the usual choice.',
    'climate.scenLow': 'Filled in for you when you pick the scenario. Australia requires 1.5°C.',
    'climate.scenHighName': 'The scenario where the world does little more than today: warming of about 3°C, low carbon prices, but more heat, drought, floods and fires. Australia requires one of 2.5°C or more. NGFS Current Policies is the usual choice.',
    'climate.scenHigh': 'Filled in for you when you pick the scenario. Australia requires 2.5°C or more.',
    'climate.finEffects': 'Whether you have put money figures on the climate risks and opportunities. The Scenario analysis card below does this for each scenario: with it filled in, choose Yes.',
    'climate.transition': 'A plan that says how the business will move to its targets: the actions, their timing, cost and the emissions each saves.',
    'climate.carbonPrice': 'A price the organisation puts on each tonne of its own emissions when it decides on investments, so low-emission options win. Leave blank if you do not use one.',
    'climate.boardClimate': 'Whether the board (or a board committee) regularly oversees climate risks and opportunities. The standards ask who, how often and how.',
    'climate.climatePay': 'Whether executives\' bonuses or incentives depend partly on climate targets.',
    'climate.risks': 'The climate changes that could cost the business money. Physical risks come from the weather and climate (floods, heat, drought, fires); transition risks come from the move to a low-carbon economy (carbon prices, new rules, customers\' demands). Use ✨ Write with AI to get a first list from your data.',
    'climate.opps': 'Where climate change could help the business: cheaper energy, new low-carbon products, efficiency, new customers. ✨ Write with AI drafts these with the risks.',
    'climate.offsets': 'Carbon credits the organisation retired (used up) this year. They are reported separately and never subtracted from Scope 1, 2 or 3.',
    'org.auEntity': 'The kind of company. In Australia this decides whether the sustainability reporting law applies: mainly companies that lodge financial reports with ASIC.',
    'org.auAssets': 'Total assets on the consolidated balance sheet at the end of the year, in AUD millions. One of the three size tests for the reporting group.',
    'org.auNger': 'Whether the organisation reports under the National Greenhouse and Energy Reporting scheme. NGER reporters are brought in early (Group 1 or 2) whatever their size.',
    'org.auGroup': 'Australia brings companies in by group: Group 1 from 2025, Group 2 from July 2026, Group 3 from July 2027. Leave it on Auto and Champ works it out from the size tests.',
    'org.auNoMaterial': 'Only for Group 3: if the organisation has no material climate risks or opportunities, it can say so in a short statement instead of full climate disclosures.',
    'org.auNoMaterialWhy': 'How the board decided there are no material climate risks: what it looked at, the time horizons, and why none could affect cash flows or finance. Keep the records.',
    'org.auDirectors': 'The directors who sign the directors\' declaration, one per line. The declaration is added at the end of the report.',
    'org.auDeclStatus': 'Where the directors\' declaration is up to. Once it is signed, lock the data in the Assurance panel so the figures cannot change.',
    'org.boundary': 'How the organisation decides which emissions are its own. Operational control (the sites it runs) is the most common.',
    'org.assurance': 'Whether an independent auditor checks the sustainability figures. Limited assurance is a lighter review; reasonable assurance is a full audit.',
    'carbon.fset': 'The emission factors used to turn fuel and electricity into tonnes of CO2e. Pick your country\'s official set; in Australia, the NGA Factors.',
    'carbon.elec': 'Electricity bought from the grid in the year, in MWh (1 MWh is 1,000 kWh, as on the bills).',
    'carbon.green': 'The part of the electricity bought that is certified renewable (GreenPower, a renewable PPA or certificates). It lowers market-based Scope 2.',
    'carbon.refrig': 'Refrigerant gas topped up in air conditioners, chillers and fridges in the year. A top-up replaces gas that leaked.',
    'carbon.baseYear': 'The year targets are measured from. Pick a year with reliable data.' };
  function helpBtn(sec, k, label) { return '<button type="button" class="esg-q" data-help="' + sec + '.' + k + '" aria-label="What is ' + esc(label) + '?" title="What is this?">?</button>'; }
  function showHelp(btn) { var fk = btn.getAttribute('data-help'), p = fk.split('.'), f = ((SC.sec[p[0]] || {}).fields || []).filter(function (x) { return x[0] === p[1]; })[0] || [p[1], p[1]], old = document.getElementById('esgHelpPop');
    if (old) { var same = old.getAttribute('data-for') === fk; old.remove(); if (same) return; }
    var txt = HELP[fk] || f[4] || 'Ask Champ for what this means and how to fill it in for your organisation.';
    if (!isAUe(V.e)) txt = txt.split(/(?<=\.)\s+/).filter(function (x) { return !/Australia/.test(x); }).join(' ') || txt;   // Australian rules only for Australian companies
    var pop = document.createElement('div'); pop.id = 'esgHelpPop'; pop.setAttribute('data-for', fk); pop.setAttribute('role', 'dialog');
    pop.style.cssText = 'position:absolute;z-index:60;max-width:340px;background:#fff;border:1px solid #d6d3c4;border-radius:10px;padding:10px 12px;box-shadow:0 6px 20px rgba(0,0,0,.12);font-size:13px;line-height:1.45';
    pop.innerHTML = '<b>' + esc(f[1]) + '</b><p style="margin:4px 0 8px">' + esc(txt) + '</p><div class="row" style="gap:6px"><button type="button" class="btn btn-sm btn-gold" data-helpask="1">✨ Ask Champ more</button><button type="button" class="btn btn-sm" data-helpx="1">Close</button></div>';
    document.body.appendChild(pop); var r = btn.getBoundingClientRect(); pop.style.top = (window.scrollY + r.bottom + 6) + 'px'; pop.style.left = Math.max(8, Math.min(window.scrollX + r.left - 20, window.scrollX + document.documentElement.clientWidth - pop.offsetWidth - 8)) + 'px';
    pop.querySelector('[data-helpx]').onclick = function () { pop.remove(); };
    pop.querySelector('[data-helpask]').onclick = function () { pop.remove(); var o = V.e.org || {}, q = 'In our ESG report (' + (o.industry || 'our industry') + ', ' + (o.country || 'our country') + '), what does "' + f[1] + '" mean, how should we fill it in, and can you give an example?';
      if (M.guide && M.guide.ask) M.guide.ask(q); else toast('Ask Champ is not available on this page'); }; }
  document.addEventListener('click', function (ev) { var b = ev.target.closest && ev.target.closest('.esg-q'); if (b) { ev.preventDefault(); ev.stopPropagation(); showHelp(b); return; }
    var pop = document.getElementById('esgHelpPop'); if (pop && !(ev.target.closest && ev.target.closest('#esgHelpPop'))) pop.remove(); }, true);
  var INTRO = { org: 'Who is reporting, for what period, and how. This becomes the basis of preparation in the statement and the report.',
    carbon: 'Scope 1 (fuels you burn and refrigerant leaks) and Scope 2 (electricity you buy). The factor set fills the emission factors; leave a factor blank to use the set\'s value, or type your own.',
    scope3: 'Scope 3: the value chain. Enter the categories you can measure now; blank factors use the indicative defaults shown. Add more categories each year.',
    resources: 'Energy, water and waste, and the environmental management system.', climate: 'Climate-related risks, opportunities and targets: the heart of IFRS S2, AASB S2 and TCFD.',
    workforce: 'Who works here, and how safe they are. Women in management is measured against everyone in management.', rights: 'Human rights, labour standards, child labour, modern slavery and Indigenous peoples.',
    community: 'Community, suppliers and customers.', board: 'The board: its make-up, independence and oversight of sustainability.', ethics: 'Ethics, anti-corruption, risk, cyber security and tax.', certs: 'Management systems and certifications.' };
  // a data tab: the activity data, and (for emissions) the factors and the electricity bills on their own sub-tabs, so no tab runs on for screens
  function formTab(sec) {
    var s = SC.sec[sec]; if (!s) return '<div class="empty">Not found</div>';
    var acts = s.fields.filter(function (f) { return !isF(f[0]); }), facs = s.fields.filter(function (f) { return isF(f[0]); }), p = pillarOf(sec);
    var SUB = [['data', sec === 'carbon' ? 'Fuels & electricity' : sec === 'scope3' ? 'Activity data' : 'Data']];
    if (sec === 'carbon') SUB.push(['bills', 'Electricity bills' + ((V.e.bills || []).length ? ' (' + V.e.bills.length + ')' : '')]);
    if (facs.length) SUB.push(['factors', 'Emission factors']);
    if (facs.length) SUB.push(['library', 'Factor library']);
    var sub = (V.subs || {})[sec] || 'data'; if (!SUB.some(function (x) { return x[0] === sub; })) sub = 'data';
    if (sub === 'library') return subBar(SUB, sub, s.title) + libraryCard(sec);
    var left = sub === 'bills' ? billsCard() : sub === 'factors' ? '<div class="card"><h3 style="margin:0 0 4px">Emission factors</h3><p class="muted" style="margin:0 0 12px;font-size:13px">Indicative defaults are shown in grey: leave a factor blank to use the set\'s value, or type your own. Check them against the current official set before you report.</p><div class="esg-form">' + facs.map(function (f) { return field(sec, f); }).join('') + '</div></div>'
      : '<div class="card"><div class="row" style="margin-bottom:6px"><h3 style="margin:0">' + esc(s.title) + '</h3><span class="sp"></span><button class="btn btn-sm" type="button" data-import="1">📥 Import from a spreadsheet</button></div><p class="muted" style="margin:0 0 12px;font-size:13px">' + esc(INTRO[sec] || '') + '</p>' + (sec === 'carbon' ? vaultBanner() + gridCard() : '') + (sec === 'org' ? auBanner() + assureCard() + ((M.me || {}).owner ? '<div class="esg-vf" id="esgApi" style="background:#fafafa">🔌 <b>Partner API access</b> <span class="muted">Loading…</span></div>' : '') : '') + (sec === 'climate' ? scenCard() : '') + '<div class="esg-form">' + acts.map(function (f) { return field(sec, f); }).join('') + '</div></div>';
    return (SUB.length > 1 ? subBar(SUB, sub, s.title) : '') + '<div class="esg-split"><div>' + left + '</div><div><div class="card esg-res" id="esgRes">' + results(sec) + '</div>' + (p ? insightCard(p) : '') + '</div></div>';
  }
  /* ---------- 📚 the emission factor library: every published factor, searchable by country, kind and source; one press fills the field ---------- */
  var EF = null, LF = { q: '', country: '', cat: '', std: '', field: '', n: 40 };
  var efLoad = function () { return EF ? Promise.resolve(EF) : api('esgFactors', {}).then(function (d) { EF = d.factors; return EF; }); };
  var FIELDN = { 'carbon.fElec': 'Grid electricity', 'carbon.fDiesel': 'Diesel', 'carbon.fPetrol': 'Petrol', 'carbon.fJet': 'Jet fuel', 'carbon.fLpg': 'LPG', 'carbon.fGas': 'Natural gas', 'carbon.refGwp': 'Refrigerant GWP' };
  function efLabel(x) { return x.std + ' ' + x.year + ' · ' + [x.name, x.region, x.country === 'Global' ? '' : x.country].filter(Boolean).join(', '); }
  function libraryCard(sec) {
    if (!EF) { efLoad().then(function () { if (V.tab === sec) body(); }).catch(fail); return '<div class="card empty">Loading the emission factor library…</div>'; }
    var uniq = function (k) { return EF.map(function (x) { return x[k]; }).filter(function (v, i, a) { return v && a.indexOf(v) === i; }).sort(); };
    var sel = function (id, k, all, L) { return '<label>' + all + '<select id="' + id + '"><option value="">All</option>' + L.map(function (v) { return '<option' + (v === LF[k] ? ' selected' : '') + '>' + esc(v) + '</option>'; }).join('') + '</select></label>'; };
    var fields = EF.map(function (x) { return x.field; }).filter(function (v, i, a) { return a.indexOf(v) === i; });
    return '<div class="card"><div class="row"><h3 style="margin:0">Emission factor library</h3><span class="muted" style="font-size:13px">' + EF.length + ' factors from ' + uniq('std').length + ' sources, ' + uniq('country').length + ' countries and regions</span></div>' +
      '<p class="muted" style="font-size:13px;margin:6px 0 12px">Search by country, state, fuel, gas or source, then press <b>Use</b> to put the factor in your report. The report records which factor and edition you used. Values are copied from the published sources: check them against the current release before you report.</p>' +
      '<div class="esg-form esg-form-4 esg-lf"><label class="esg-span-2">Search<input id="lfQ" type="search" value="' + esc(LF.q) + '" placeholder="e.g. New South Wales, Sabah, diesel, R-410A, DESNZ, IEA"></label>' + sel('lfCountry', 'country', 'Country', uniq('country')) + sel('lfCat', 'cat', 'Kind', uniq('cat')) +
        sel('lfStd', 'std', 'Source or standard', uniq('std')) + '<label>For the field<select id="lfField"><option value="">Any</option>' + fields.map(function (f) { var nm = FIELDN[f] || ((SC.fields.filter(function (y) { return y.id === f; })[0] || {}).label || f).replace(/^Factor: /, ''); return '<option value="' + f + '"' + (f === LF.field ? ' selected' : '') + '>' + esc(nm) + '</option>'; }).join('') + '</select></label>' +
        '<label class="esg-span-2" style="align-self:end"><button class="btn btn-sm" type="button" id="lfClear">Clear the filters</button></label></div><div id="lfRes">' + libRows() + '</div></div>';
  }
  function libRows() {
    var q = LF.q.toLowerCase().split(/\s+/).filter(Boolean), used = {}; Object.keys(V.e.efsrc || {}).forEach(function (k) { used[V.e.efsrc[k].id] = k; });
    var L = EF.filter(function (x) { if (LF.country && x.country !== LF.country) return false; if (LF.cat && x.cat !== LF.cat) return false; if (LF.std && x.std !== LF.std) return false; if (LF.field && x.field !== LF.field) return false;
      var hay = [x.cat, x.name, x.region, x.country, x.std, x.source, x.year, x.unit, FIELDN[x.field] || ''].join(' ').toLowerCase(); return q.every(function (w) { return hay.indexOf(w) >= 0; }); });
    var home = ((V.e.org || {}).country || '').toLowerCase(); L.sort(function (a, b) { return (b.country.toLowerCase() === home) - (a.country.toLowerCase() === home); });
    if (!L.length) return '<p class="muted" style="margin:12px 0">No factor matches. Try fewer words, or clear the filters. For a country not listed, the IEA national average or the IPCC defaults apply.</p>';
    return '<p class="muted" style="font-size:12.5px;margin:10px 0 6px">' + pl(L.length, 'factor') + (L.length > LF.n ? ', showing the first ' + LF.n : '') + '</p><div class="tbl-wrap"><table class="tbl esg-tbl esg-eflib"><thead><tr><th>Kind</th><th>Factor</th><th>Country · region</th><th class="r">Value</th><th>Source</th><th></th></tr></thead><tbody>' +
      L.slice(0, LF.n).map(function (x) { var u = used[x.id]; return '<tr' + (u ? ' class="on"' : '') + '><td>' + esc(x.cat) + '</td><td><b>' + esc(x.name || FIELDN[x.field] || '') + '</b></td><td>' + esc(x.country) + (x.region ? '<div class="muted" style="font-size:11.5px">' + esc(x.region) + '</div>' : '') + '</td>' +
        '<td class="r"><b>' + esc(String(x.value)) + '</b><div class="muted" style="font-size:11.5px">' + esc(x.unit) + '</div></td><td>' + esc(x.std) + ' · ' + esc(x.year) + '<div class="muted" style="font-size:11.5px" title="' + esc(x.source + (x.note ? '. ' + x.note : '')) + '">' + esc(x.source) + (x.note ? ' · ' + esc(x.note) : '') + '</div></td>' +
        '<td>' + (u ? '<span class="pill t-green">✓ In use</span>' : '<button class="btn btn-sm btn-gold" type="button" data-efuse="' + x.id + '">Use</button>') + '</td></tr>'; }).join('') + '</tbody></table></div>' +
      (L.length > LF.n ? '<div class="row" style="justify-content:center;margin-top:10px"><button class="btn btn-sm" type="button" id="lfMore">Show ' + Math.min(40, L.length - LF.n) + ' more</button></div>' : '');
  }
  function useFactor(id) {
    var x = EF.filter(function (y) { return y.id === id; })[0]; if (!x) return;
    var sec = x.field.split('.')[0], k = x.field.split('.')[1], prev = (V.e[sec] || {})[k];
    V.e[sec] = V.e[sec] || {}; V.e[sec][k] = x.value; V.e.efsrc = Object.assign({}, V.e.efsrc); V.e.efsrc[x.field] = { id: x.id, label: efLabel(x), value: x.value };
    touch(sec); touch('efsrc');
    toast((FIELDN[x.field] || 'Factor') + ' set to ' + x.value + ' ' + x.unit + ' (' + x.std + ' ' + x.year + ')' + (prev != null && String(prev) !== String(x.value) ? ', was ' + prev : ''));
    var r = $('#lfRes'); if (r) { r.innerHTML = libRows(); wireLib(); }
  }
  function wireLib() {
    var r = $('#lfRes'); if (!r) return;
    r.querySelectorAll('[data-efuse]').forEach(function (b) { b.onclick = function () { useFactor(b.getAttribute('data-efuse')); }; });
    var m = $('#lfMore'); if (m) m.onclick = function () { LF.n += 40; r.innerHTML = libRows(); wireLib(); };
  }

  /* ---------- 🧾 electricity bills: upload them, Champ reads the kWh, you check, Scope 2 uses the total ---------- */
  function billSum() {
    var B = V.calc.bills || {}, c = V.e.carbon || {}, differs = B.n && (Math.abs((c.elec || 0) - B.mwh) > 0.001 || Math.abs((c.green || 0) - B.greenMwh) > 0.001);
    return (B.n ? '<div class="esg-billsum"><span><b>' + nf(B.mwh, 1) + '</b> MWh</span><span><b>' + nf(B.greenMwh, 1) + '</b> MWh renewable</span><span><b>' + B.n + '</b> bill' + (B.n === 1 ? '' : 's') + ' · ' + B.sites + ' site' + (B.sites === 1 ? '' : 's') + '</span><span><b>' + nf(B.days) + '</b> meter-days</span>' + Object.keys(B.cost || {}).map(function (k) { return '<span><b>' + nf(B.cost[k], 0) + '</b> ' + esc(k) + '</span>'; }).join('') +
        (differs ? '<button class="btn btn-sm btn-gold" type="button" id="blUse">Use the bills\' total for Scope 2</button>' : '<span class="t-green">✓ Scope 2 uses the bills\' total</span>') + '</div>' : '');
  }
  function billsCard() {
    var L = V.e.bills || [], B = V.calc.bills || {}, c = V.e.carbon || {}, busy = V.ai[V.id + ':bills'];
    var head = '<span>Bill</span><span>Site · meter</span><span>Period</span><span class="r">kWh</span><span></span>';
    var line = function (x) { return '<span class="n">' + esc(x.supplier || 'Bill') + '<small class="muted">' + esc(x.file || '') + '</small></span><span>' + esc(x.site || '') + '<small class="muted">' + esc(x.meter || '') + '</small></span><span>' + esc(x.from && x.to ? dt(x.from) + ' to ' + dt(x.to) : '–') + '<small class="muted">' + (x.cost != null ? esc((x.cur || '') + ' ' + nf(x.cost, 2)) : '') + '</small></span><span class="r"><b>' + nf(x.kwh) + '</b>' + (x.green ? '<small class="t-green">' + nf(x.green) + ' green</small>' : '') + '</span>'; };
    var ed = function (x, i) { return '<div class="esg-form esg-form-4" data-bli="' + i + '"><label>Supplier' + inp('data-bl', 'supplier', x.supplier, ' maxlength="80"') + '</label><label>Site' + inp('data-bl', 'site', x.site, ' maxlength="120"') + '</label><label>Meter or NMI' + inp('data-bl', 'meter', x.meter, ' maxlength="40"') + '</label><label>File' + inp('data-bl', 'file', x.file, ' maxlength="120"') + '</label>' +
      '<label>From<input type="date" data-bl="from" value="' + esc(x.from || '') + '"></label><label>To<input type="date" data-bl="to" value="' + esc(x.to || '') + '"></label><label>Electricity used' + numIn('data-bl', 'kwh', x.kwh, 'kWh') + '</label><label>Of which renewable' + numIn('data-bl', 'green', x.green, 'kWh') + '</label>' +
      '<label>Amount' + numIn('data-bl', 'cost', x.cost, '') + '</label><label>Currency' + inp('data-bl', 'cur', x.cur, ' maxlength="6"') + '</label><label class="full">Notes' + inp('data-bl', 'note', x.note, ' maxlength="200"') + '</label></div><div class="row" style="justify-content:flex-end;margin-top:8px"><button class="btn btn-sm" type="button" data-bldel="' + i + '">🗑 Remove</button></div>'; };
    var differs = B.n && (Math.abs((c.elec || 0) - B.mwh) > 0.001 || Math.abs((c.green || 0) - B.greenMwh) > 0.001);
    return '<div class="card"><div class="row"><h3 style="margin:0">Electricity bills</h3><span class="sp"></span><button class="btn btn-sm btn-gold" type="button" id="blPick"' + (busy ? ' disabled' : '') + '>' + (busy ? '✨ Reading…' : '📄 Upload bills') + '</button><input type="file" id="blFile" accept=".pdf,application/pdf" multiple hidden><button class="btn btn-sm" type="button" id="blAdd">＋ Type one in</button></div>' +
      '<p class="muted" style="font-size:13px;margin:8px 0 0">Upload your electricity bills (PDF, several at once). ✨ Champ reads the supplier, site, meter, billing period, kWh used, GreenPower or renewable kWh and the amount. Check each line, then use the total for Scope 2. The figures stay with the report; keep the original bills for assurance. For interval or portal data in a spreadsheet, use 📥 Import.</p>' +
      '<div id="esgBillSum">' + billSum() + '</div>' + '</div>' +
      rowList('bills', L, head, line, ed, 'No bills yet. Upload the year\'s electricity bills, or type one in.');
  }
  function wireUse() { var u = $('#blUse'); if (u) u.onclick = function () { var B = V.calc.bills; V.e.carbon = V.e.carbon || {}; V.e.carbon.elec = B.mwh; V.e.carbon.green = B.greenMwh; touch('carbon'); toast('Scope 2 now uses ' + nf(B.mwh, 1) + ' MWh from the bills'); }; }
  function readBills(files) {
    var id = V.id, ent = V.e, key = id + ':bills', list = Array.prototype.slice.call(files || []), added = 0, warn = [];
    if (!list.length) return;
    if (!M.readDoc) return fail(new Error('The document reader did not load. Reload the page.'));
    V.ai[key] = true; body();
    var one = function (f) {
      if (!/\.pdf$/i.test(f.name)) { warn.push(f.name + ': only PDF bills can be read'); return Promise.resolve(); }
      return M.readDoc(f).then(function (x) { return new Promise(function (res) { bg({ mode: 'esgBill', text: String(x.text || '').slice(0, 120000), file: f.name }, function (r) {
        ent.bills = ent.bills || []; r.bills.forEach(function (b) { b.id = 'N' + rid().slice(0, 10).toUpperCase(); ent.bills.push(b); added++; }); if (r.bills.length) { var S0 = q(id); S0.ent = ent; S0.parts.bills = 1; } (r.warnings || []).forEach(function (w) { warn.push(f.name + ': ' + w); }); res(); },
        function (e) { warn.push(f.name + ': ' + e.message); res(); }); }); }, function (e) { warn.push(f.name + ': ' + e.message); });
    };
    list.reduce(function (p, f) { return p.then(function () { return one(f); }); }, Promise.resolve()).then(function () {
      V.ai[key] = false; if (added) { var S = q(id); S.ent = ent; S.parts.bills = 1; saveNow(id).catch(function (e) { if (!e.shown) fail(e); }); }
      if (V.e === ent) body();
      toast(added ? 'Read ' + pl(added, 'bill') + ': check each line' + (warn.length ? ' (' + warn.length + ' note' + (warn.length === 1 ? '' : 's') + ')' : '') : 'No bills could be read');
      if (warn.length) M.modal('<h2>Notes from reading the bills</h2><ul class="esg-ul" style="margin:10px 0">' + warn.map(function (w) { return '<li>' + esc(w) + '</li>'; }).join('') + '</ul><div class="actions" style="justify-content:flex-end"><button class="btn" data-close type="button">OK</button></div>');
    });
  }

  function results(sec) {
    var c = V.calc, em = c.em, e = V.e;
    if (sec === 'org') return '<h3>What this report covers</h3>' + kvHtml([['Organisation', (e.org || {}).name], ['Reporting year', (e.org || {}).year], ['Period', [(e.org || {}).from, (e.org || {}).to].filter(Boolean).join(' to ')], ['Boundary', (e.org || {}).boundary], ['Assurance', (e.org || {}).assurance], ['Standards', (e.std || []).map(stdShort).join(', ')]]) +
      '<p class="muted" style="font-size:12.5px;margin-top:10px">Revenue and headcount give the emissions intensity and the per-employee figures.</p>';
    if (sec === 'carbon') {
      var S = [['Diesel', em.s1.diesel], ['Petrol', em.s1.petrol], ['Jet fuel', em.s1.jet], ['LPG', em.s1.lpg], ['Natural gas', em.s1.gas], ['Refrigerants', em.s1.refrig]].filter(function (x) { return x[1] != null; });
      return '<h3>Scope 1 and 2</h3><div class="esg-big"><b>' + nf((em.s1t || 0) + (em.s2loc || 0)) + '</b><span>tCO2e, Scope 1 and 2 (location based)</span></div>' +
        bars(S.map(function (x) { return [x[0], x[1]]; }).concat(em.s2loc != null ? [['Electricity (Scope 2)', em.s2loc]] : []), 't') +
        kvHtml([['Scope 1', tco(em.s1t)], ['Scope 2 location based', tco(em.s2loc)], ['Scope 2 market based', tco(em.s2mkt)], ['Grid factor used', nf(em.elecFactor, 4) + ' kgCO2e/kWh'], ['Intensity', em.intensity != null ? nf(em.intensity, 1) + ' tCO2e per $M revenue' : 'Add revenue (Organisation)'],
          ['Sector (indicative)', em.bench ? nf(em.bench) + ' t per $M · you are ' + (em.vsBench <= 0 ? Math.abs(em.vsBench) + '% below' : em.vsBench + '% above') : '–'], ['Against the base year', em.vsBase != null ? (em.vsBase <= 0 ? '▼ ' + Math.abs(em.vsBase) : '▲ ' + em.vsBase) + '%' : 'Add the base year']]);
    }
    if (sec === 'scope3') { var L3 = [['Purchased goods', 'purch'], ['Freight', 'freight'], ['Landfill', 'landfill'], ['Recycling', 'recycled'], ['Flights', 'air'], ['Car travel', 'car'], ['Hotel nights', 'hotel'], ['Commuting', 'commute'], ['Water', 'water']].filter(function (x) { return em.s3[x[1]] != null; });
      return '<h3>Scope 3</h3><div class="esg-big"><b>' + nf(em.s3t) + '</b><span>tCO2e across ' + pl(L3.length, 'category') + '</span></div>' + bars(L3.map(function (x) { return [x[0], em.s3[x[1]]]; }), 't') +
        '<p class="muted" style="font-size:12.5px">Total footprint: <b>' + tco(em.total) + '</b>' + (em.perFte != null ? ' · ' + nf(em.perFte, 1) + ' t per employee' : '') + ' (about ' + nf(em.cars) + ' cars driven for a year).</p>'; }
    if (sec === 'resources') { var r = e.resources || {}; return '<h3>Resources</h3>' + kvHtml([['Energy used', em.energy != null ? nf(em.energy) + ' MWh' : '–'], ['Renewable share', r.renewPct != null ? r.renewPct + '%' : '–'], ['Water withdrawn', r.waterWd != null ? nf(r.waterWd) + ' m3' : '–'], ['Waste', r.wasteT != null ? nf(r.wasteT) + ' t' + (r.divertPct != null ? ' · ' + r.divertPct + '% diverted' : '') : '–'], ['ISO 14001', r.iso14001 || '–']]) + gapsHtml(c.env.why); }
    if (sec === 'climate') { var k = e.climate || {}, risks = (k.risks || '').split('\n').filter(Boolean); return '<h3>Climate</h3>' + kvHtml([['Target', k.tgtPct != null ? k.tgtPct + '% cut by ' + (k.tgtYear || '?') + ' from ' + ((e.carbon || {}).baseYear || 'the base year') : 'Not set'], ['Net zero', k.netZero || 'Not set'], ['Science-based', k.sbti || '–'], ['Scenario analysis', k.scenario || '–'], ['Transition plan', k.transition || '–']]) +
      (risks.length ? '<h4 style="margin:12px 0 6px">Climate risks</h4><ul class="esg-ul">' + risks.map(function (x) { var p0 = x.split('·').map(function (y) { return y.trim(); }); return '<li><b>' + esc(p0[0]) + '</b>' + (p0[1] ? ' <span class="pill">' + esc(p0[1]) + '</span>' : '') + (p0[2] ? ' <span class="pill t-' + (/high/i.test(p0[2]) ? 'red' : /med/i.test(p0[2]) ? 'amber' : 'green') + '">' + esc(p0[2]) + '</span>' : '') + '</li>'; }).join('') + '</ul>' : ''); }
    if (pillarOf(sec) === 'soc') { var w = e.workforce || {}, ages = [['Under 18', w.under18], ['18 to 40', w.a18], ['41 to 55', w.a41], ['Over 55', w.a55]].filter(function (x) { return x[1] != null; });
      return '<h3>Social score <b class="t-' + rag(c.soc.score) + '">' + c.soc.score + '</b><small class="muted"> / 100</small></h3>' + meter([['Core', c.soc.core, 75], ['Enhancement', c.soc.opt, 25]]) +
        kvHtml([['Women in the workforce', c.soc.womenPct != null ? c.soc.womenPct + '%' : '–'], ['Women in management', c.soc.womenMgmtPct != null ? c.soc.womenMgmtPct + '%' : '–'], ['Turnover', w.fte && w.leavers != null ? nf(w.leavers / w.fte * 100, 1) + '%' : '–'], ['Injuries · fatalities', (w.injuries != null ? w.injuries : '–') + ' · ' + (w.deaths != null ? w.deaths : '–')], ['LTIFR', w.ltifr != null ? w.ltifr : '–']]) +
        (ages.length ? '<h4 style="margin:12px 0 6px">Age profile</h4>' + bars(ages, '') : '') + gapsHtml(c.soc.why); }
    if (pillarOf(sec) === 'gov') return '<h3>Governance score <b class="t-' + rag(c.gov.score) + '">' + c.gov.score + '</b><small class="muted"> / 100</small></h3>' + meter([['Core', c.gov.core, 75], ['Enhancement', c.gov.opt, 25], ['GRI 2 alignment', c.gov.gri, 100]]) + radar(c.gov.radar) +
      kvHtml([['Women on the board', c.gov.boardWomenPct != null ? c.gov.boardWomenPct + '%' : '–'], ['Independent directors', (e.board || {}).indepPct != null ? e.board.indepPct + '%' : '–']]) + gapsHtml(c.gov.why);
    return '';
  }
  function kvHtml(L) { return '<table class="esg-kv">' + L.filter(function (x) { return x[1] != null && x[1] !== ''; }).map(function (x) { return '<tr><th>' + esc(x[0]) + '</th><td>' + esc(String(x[1])) + '</td></tr>'; }).join('') + '</table>'; }
  function gapsHtml(L) { return L && L.length ? '<div class="esg-gaps"><b>To strengthen</b><ul>' + L.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul></div>' : ''; }
  function bars(L, unit) { var mx = Math.max.apply(null, L.map(function (x) { return x[1] || 0; }).concat([1])); return L.length ? '<div class="esg-bars">' + L.map(function (x) { return '<div class="esg-bar"><span>' + esc(x[0]) + '</span><i><b style="width:' + Math.max(1.5, (x[1] || 0) / mx * 100) + '%"></b></i><em>' + nf(x[1], x[1] < 10 ? 1 : 0) + (unit ? ' ' + unit : '') + '</em></div>'; }).join('') + '</div>' : '<p class="muted" style="font-size:13px">Nothing entered yet.</p>'; }
  function meter(L) { return '<div class="esg-meters">' + L.map(function (x) { return '<div><span>' + esc(x[0]) + '</span><i><b style="width:' + Math.min(100, x[1] / x[2] * 100) + '%"></b></i><em>' + x[1] + ' / ' + x[2] + '</em></div>'; }).join('') + '</div>'; }
  function radar(R) {   // the governance radar (six axes)
    var cx = 120, cy = 104, r = 78, n = R.length, pt = function (i, v) { var a = -Math.PI / 2 + i * 2 * Math.PI / n; return [cx + Math.cos(a) * r * v / 100, cy + Math.sin(a) * r * v / 100]; };
    var ring = function (v) { return R.map(function (x, i) { return pt(i, v).join(','); }).join(' '); };
    return '<svg class="esg-radar" viewBox="0 0 240 210" role="img" aria-label="Governance maturity radar">' + [25, 50, 75, 100].map(function (v) { return '<polygon points="' + ring(v) + '" class="rg"/>'; }).join('') +
      R.map(function (x, i) { var p = pt(i, 100), q = pt(i, 122); return '<line x1="' + cx + '" y1="' + cy + '" x2="' + p[0] + '" y2="' + p[1] + '" class="rg"/><text x="' + q[0] + '" y="' + q[1] + '" text-anchor="' + (Math.abs(q[0] - cx) < 8 ? 'middle' : q[0] > cx ? 'start' : 'end') + '" dominant-baseline="middle">' + esc(x[0]) + '</text>'; }).join('') +
      '<polygon points="' + R.map(function (x, i) { return pt(i, x[1]).join(','); }).join(' ') + '" class="rv"/>' + R.map(function (x, i) { var p = pt(i, x[1]); return '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="3" class="rp"><title>' + esc(x[0] + ': ' + x[1]) + '</title></circle>'; }).join('') + '</svg>';
  }

  /* ---------- ✨ Champ's recommendations for a pillar ---------- */
  var PNAME = { env: 'Environment', soc: 'Social', gov: 'Governance' };
  function insightCard(p) {
    var I = (V.e.insights || {})[p], busy = V.ai[V.id + ':' + p];
    return '<div class="card esg-ai" id="esgAi-' + p + '"><div class="row"><h3 style="margin:0">✨ Champ on ' + PNAME[p] + '</h3><span class="sp"></span><button class="btn btn-sm btn-gold" type="button" data-ins="' + p + '"' + (busy ? ' disabled' : '') + '>' + (busy ? 'Thinking…' : I ? 'Ask again' : 'Get recommendations') + '</button></div>' +
      (I ? '<p style="margin:10px 0 6px"><b>' + esc(I.headline) + '</b></p>' + (I.strengths.length ? '<p class="muted" style="font-size:12.5px;margin:0 0 6px">Strengths: ' + esc(I.strengths.join(' · ')) + '</p>' : '') +
        '<ol class="esg-recs">' + I.recs.map(function (r) { return '<li><b>' + esc(r.title) + '</b>' + (r.standard ? ' <span class="pill">' + esc(r.standard) + '</span>' : '') + '<div class="muted">' + esc(r.why) + '</div><div>' + esc(r.how) + '</div></li>'; }).join('') + '</ol><small class="muted">' + esc(when(I.at)) + '</small>'
        : '<p class="muted" style="font-size:13px;margin:8px 0 0">Five practical recommendations from your ' + PNAME[p].toLowerCase() + ' data, each tied to the disclosure it improves. They are also used when Champ writes the report.</p>') + '</div>';
  }
  function bg(payload, onDone, onErr) {   // a background AI job, then ask how it is going until it is done
    var id = rid(), t0 = Date.now();
    fetch('/.netlify/functions/planai-background', { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json', 'X-MBS-Admin': '1', 'X-Champ-Lang': (window.ChampI18n && window.ChampI18n.get()) || 'en' }, body: JSON.stringify(Object.assign({ id: id }, payload)) })
      .then(function (r) { if (r.status === 401 || r.status === 403) throw new Error('Your session has ended. Sign in again.'); if (r.status !== 202 && !r.ok) throw new Error('Could not start the AI (' + r.status + ')'); })
      .then(function poll() { return new Promise(function (res) { setTimeout(res, 3000); }).then(function () { return api('esgAiStatus', { id: id }); }).then(function (d) {
        if (d.status === 'done' && d.esg) return onDone(d.esg);
        if (d.status === 'error') throw new Error(d.error || 'The AI could not finish');
        if (Date.now() - t0 > 900000) throw new Error('The AI is taking too long. Try again.');
        return poll(); }); }).catch(onErr);
  }
  M.esgFlush = function () { return flush(); };   // 💾 the report's pending edits saved first (the AI reads the saved figures)
  M.esgBg = bg;   // ✨ for Ask AI and the suggestions (admin-esgai.js, admin-esgctl.js)
  function askInsight(p) {
    var id = V.id, ent = V.e, key = id + ':' + p, show = function () { if (V.e !== ent) return; var b = $('#esgAi-' + p); if (b) { b.outerHTML = insightCard(p); wire($('#esgBody')); } };
    V.ai[key] = true; show();
    var stop = function (e) { V.ai[key] = false; show(); if (!e.shown) fail(e); };
    flush().then(function () { bg({ mode: 'esgInsight', esg: id, pillar: p }, function (r) { V.ai[key] = false; var o = {}; o[p] = r.insight; ent.insights = Object.assign({}, ent.insights, o); show(); toast('Recommendations ready'); }, stop); }, stop);
  }

  /* ---------- 📥 import: a CSV or Excel sheet from another system (energy portal, HR, payroll, safety, finance), matched to the ESG fields ---------- */
  var norm = function (t) { return String(t == null ? '' : t).toLowerCase().replace(/\(.*?\)/g, '').replace(/[^a-z0-9]+/g, ' ').trim(); };
  function parseCsv(t) {
    var rows = [], row = [], cur = '', qd = false, sep = (t.split('\n')[0].match(/;/g) || []).length > (t.split('\n')[0].match(/,/g) || []).length ? ';' : t.indexOf('\t') >= 0 && t.indexOf(',') < 0 ? '\t' : ',';
    for (var i = 0; i < t.length; i++) { var ch = t[i];
      if (qd) { if (ch === '"') { if (t[i + 1] === '"') { cur += '"'; i++; } else qd = false; } else cur += ch; }
      else if (ch === '"') qd = true; else if (ch === sep) { row.push(cur); cur = ''; } else if (ch === '\n' || ch === '\r') { if (ch === '\r' && t[i + 1] === '\n') i++; row.push(cur); rows.push(row); row = []; cur = ''; } else cur += ch; }
    if (cur || row.length) { row.push(cur); rows.push(row); }
    return rows.filter(function (r) { return r.some(function (x) { return String(x).trim(); }); });
  }
  function readSheet(f) {
    if (/\.(csv|txt|tsv)$/i.test(f.name)) return f.text().then(function (t) { return parseCsv(t.replace(/^﻿/, '')); });
    if (/\.xlsx$/i.test(f.name)) return new Promise(function (res, rej) { if (window.ExcelJS) return res(); var sc = document.createElement('script'); sc.src = 'vendor/exceljs.min.js'; sc.onload = res; sc.onerror = function () { rej(new Error('Could not load the Excel reader')); }; document.head.appendChild(sc); })
      .then(function () { return f.arrayBuffer(); }).then(function (buf) { var wb = new window.ExcelJS.Workbook(); return wb.xlsx.load(buf).then(function () {
        var best = null; wb.eachSheet(function (ws) { var rows = []; ws.eachRow({ includeEmpty: false }, function (r) { var v = []; r.eachCell({ includeEmpty: true }, function (c, n) { var x = c.value; if (x && typeof x === 'object') x = x.result != null ? x.result : x.text != null ? x.text : x.richText ? x.richText.map(function (t) { return t.text; }).join('') : x instanceof Date ? x.toISOString().slice(0, 10) : ''; v[n - 1] = x == null ? '' : x; }); rows.push(v); }); if (!best || rows.length > best.length) best = rows; });
        return best || []; }); });
    return Promise.reject(new Error('Choose a CSV or Excel (.xlsx) file. Old .xls files: open in Excel and save as .xlsx.'));
  }
  function toVal(f, v) {
    if (v == null || String(v).trim() === '') return null;
    if (f.type === 'n' || f.type === 'p') { var n = Number(String(v).replace(/[^0-9.\-eE]/g, '')); return isFinite(n) && String(v).replace(/[^0-9]/g, '') !== '' ? n : null; }
    if (f.options) { var o = f.options.filter(function (x) { return norm(x) === norm(v); })[0] || (/^(y|yes|true|1)$/i.test(String(v).trim()) && f.options.indexOf('Yes') >= 0 ? 'Yes' : /^(n|no|false|0)$/i.test(String(v).trim()) && f.options.indexOf('No') >= 0 ? 'No' : null); return o; }
    if (f.type === 'd') { var d = new Date(v); return isNaN(d) ? null : d.toISOString().slice(0, 10); }
    return String(v).slice(0, f.type === 'l' ? 3000 : 200);
  }
  // match without AI: the template's field ids, or a field label in the first column (long sheets) or the header row (wide sheets)
  function autoMap(rows) {
    var F = SC.fields, byId = {}, byLabel = {}; F.forEach(function (f) { byId[f.id] = f; [f.label, (f.label.match(/\(([^)]+)\)/) || [])[1], f.id.split('.')[1]].forEach(function (n) { n = norm(n); if (n && !byLabel[n]) byLabel[n] = f; }); });
    var head = rows[0] || [], out = [], hi = head.map(norm), idCol = hi.indexOf('field id'), vCol = hi.indexOf('value');
    if (idCol < 0) for (var r = 0; r < Math.min(rows.length, 20) && idCol < 0; r++) rows[r].forEach(function (x, c) { if (byId[String(x).trim()] && idCol < 0) idCol = c; });
    if (idCol >= 0) { rows.forEach(function (r0, i) { var f = byId[String(r0[idCol] || '').trim()]; if (!f) return; var vc = vCol >= 0 ? vCol : r0.length - 1; out.push({ f: f, raw: r0[vc], src: 'row ' + (i + 1) }); }); return out; }
    rows.forEach(function (r0, i) { var f = byLabel[norm(r0[0])]; if (f && r0.length > 1) { var raw = null; for (var c = r0.length - 1; c >= 1; c--) if (String(r0[c]).trim() !== '') { raw = r0[c]; break; } out.push({ f: f, raw: raw, src: 'row ' + (i + 1) }); } });
    if (!out.length) head.forEach(function (h, c) { var f = byLabel[norm(h)]; if (!f) return; var raw = null; for (var r = 1; r < rows.length; r++) if (String(rows[r][c]).trim() !== '') { raw = rows[r][c]; break; } out.push({ f: f, raw: raw, src: 'column ' + h }); });
    return out;
  }
  var numOf = function (v) { var t = String(v == null ? '' : v).replace(/[^0-9.\-eE]/g, ''); var n = Number(t); return t !== '' && isFinite(n) ? n : null; };
  function aiMap(rows, map) {
    var byId = {}; SC.fields.forEach(function (f) { byId[f.id] = f; }); var out = [], head = rows[0] || [];
    if (map.layout === 'long') rows.forEach(function (r0, i) { var m = map.map.filter(function (x) { return norm(x.source) === norm(r0[map.nameCol]); })[0]; if (!m) return; var n = numOf(r0[map.valueCol]); out.push({ f: byId[m.field], raw: n != null && m.factor !== 1 ? n * m.factor : r0[map.valueCol], src: 'row ' + (i + 1), why: m.why }); });
    else map.map.forEach(function (m) { var c = head.map(norm).indexOf(norm(m.source)); if (c < 0) return; var vals = rows.slice(1).map(function (r0) { return r0[c]; }).filter(function (v) { return String(v).trim() !== ''; });
      if (!vals.length) return; var raw = m.sum ? vals.reduce(function (a, v) { return a + (numOf(v) || 0); }, 0) : vals[0]; if (m.factor !== 1 && numOf(raw) != null) raw = numOf(raw) * m.factor; out.push({ f: byId[m.field], raw: raw, src: 'column ' + m.source + (m.sum ? ' (sum of ' + vals.length + ')' : ''), why: m.why }); });
    return out.filter(function (x) { return x.f; });
  }
  function importModal() {
    M.modal('<h2>📥 Import data from a spreadsheet</h2><p class="muted" style="margin:4px 0 12px">Bring in metrics from another system: an energy or fleet portal, HR or payroll, safety, finance or your own workbook, as CSV or Excel. You check every value before it is saved, and the change log records the file.</p>' +
      '<div class="esg-imp-drop"><button class="btn btn-gold" type="button" id="impPick">Choose a CSV or Excel file</button><input type="file" id="impFile" accept=".csv,.tsv,.txt,.xlsx" hidden><span class="muted" id="impName">or start from the template</span><button class="btn btn-sm" type="button" id="impTpl">⬇ Template (CSV, with your current values)</button></div>' +
      '<div id="impBody"></div><div class="actions" style="justify-content:flex-end"><button class="btn" data-close type="button">Close</button><button class="btn btn-gold" id="impGo" type="button" hidden>Import the ticked values</button></div>');
    var rows = null, found = [], fname = '';
    var show = function (note) {
      var B = $('#impBody'); if (!B) return;
      if (!found.length) { B.innerHTML = '<div class="esg-gaps" style="margin:12px 0">' + esc(note || 'No field matched by name.') + ' <button class="btn btn-sm btn-gold" type="button" id="impAi">✨ Let Champ match the columns</button></div>'; var b0 = $('#impAi'); if (b0) b0.onclick = askAi; $('#impGo').hidden = true; return; }
      B.innerHTML = '<p style="margin:12px 0 6px"><b>' + pl(found.length, 'value') + '</b> found in ' + esc(fname) + (note ? ' · ' + esc(note) : '') + ' <button class="btn btn-sm" type="button" id="impAi">✨ Match again with Champ</button></p><div class="tbl-wrap" style="max-height:46vh;overflow:auto"><table class="tbl esg-tbl"><thead><tr><th><input type="checkbox" id="impAll" checked aria-label="Tick all"></th><th>Field</th><th>Now</th><th>From the file</th><th>Where</th></tr></thead><tbody>' +
        found.map(function (x, i) { var sec = x.f.id.split('.')[0], k = x.f.id.split('.')[1], now = (V.e[sec] || {})[k], v = toVal(x.f, x.raw), ok = v != null; x.v = v;
          return '<tr><td><input type="checkbox" data-imp="' + i + '"' + (ok && String(v) !== String(now) ? ' checked' : '') + (ok ? '' : ' disabled') + '></td><td><b>' + esc(x.f.label) + '</b><div class="muted" style="font-size:11.5px">' + esc(x.f.section) + '</div></td><td>' + esc(now == null ? '–' : String(now)) + '</td><td>' + (ok ? '<b>' + esc(String(v)) + '</b> ' + esc(x.f.unit || '') : '<span class="t-amber">Not readable: ' + esc(String(x.raw == null ? '' : x.raw).slice(0, 40)) + '</span>') + '</td><td class="muted" style="font-size:11.5px">' + esc(x.src) + (x.why ? '<div>' + esc(x.why) + '</div>' : '') + '</td></tr>'; }).join('') + '</tbody></table></div>';
      $('#impGo').hidden = false; $('#impAi').onclick = askAi; $('#impAll').onchange = function () { var c = this.checked; document.querySelectorAll('[data-imp]:not(:disabled)').forEach(function (x) { x.checked = c; }); };
    };
    var askAi = function () { var B = $('#impBody'); B.innerHTML = '<p class="ask-think" style="margin:12px 0">✨ Champ is matching the columns to the ESG fields…</p>'; $('#impGo').hidden = true;
      bg({ mode: 'esgMap', head: rows[0], rows: rows.slice(1, 41) }, function (m) { found = aiMap(rows, m); show(found.length ? 'matched by Champ: check them' : 'Champ found nothing it could match'); }, function (e) { show(e.message); }); };
    $('#impPick').onclick = function () { $('#impFile').click(); };
    $('#impTpl').onclick = function () { var L = [['Field id', 'Section', 'Field', 'Unit', 'Value']].concat(SC.fields.filter(function (f) { return f.type !== 'l'; }).map(function (f) { var sec = f.id.split('.')[0], k = f.id.split('.')[1], v = (V.e[sec] || {})[k]; return [f.id, f.section, f.label, f.unit || (f.options ? f.options.join(' / ') : ''), v == null ? '' : v]; }));
      var csv = '﻿' + L.map(function (r0) { return r0.map(function (x) { x = String(x); return /[",\n]/.test(x) ? '"' + x.replace(/"/g, '""') + '"' : x; }).join(','); }).join('\r\n');
      M.report.save(new Blob([csv], { type: 'text/csv' }), ((V.e.org || {}).name || 'ESG').replace(/[^\w-]+/g, '-') + '-ESG-data-template.csv'); };
    $('#impFile').onchange = function () { var f = this.files[0]; if (!f) return; fname = f.name; $('#impName').textContent = f.name; $('#impBody').innerHTML = '<p class="muted" style="margin:12px 0">Reading…</p>';
      readSheet(f).then(function (r) { rows = r; if (!rows.length) throw new Error('The file is empty.'); found = autoMap(rows); show(found.length ? 'matched by name' : ''); }).catch(function (e) { $('#impBody').innerHTML = '<div class="esg-gaps" style="margin:12px 0">' + esc(e.message) + '</div>'; }); };
    $('#impGo').onclick = function () { var n = 0, parts = {}; document.querySelectorAll('[data-imp]:checked').forEach(function (cb) { var x = found[+cb.getAttribute('data-imp')]; if (!x || x.v == null) return; var sec = x.f.id.split('.')[0], k = x.f.id.split('.')[1]; V.e[sec] = V.e[sec] || {}; V.e[sec][k] = x.v; parts[sec] = 1; n++; });
      if (!n) return toast('Tick at least one value');
      var S = q(V.id); S.ent = V.e; Object.keys(parts).forEach(function (k) { S.parts[k] = 1; }); S.source = fname;
      saveNow(V.id).then(function () { toast('Imported ' + pl(n, 'value') + ' from ' + fname); }, function (e) { if (!e.shown) fail(e); });
      var m = document.getElementById('modal'); if (M.closeModal) M.closeModal(); else if (m && m.close) m.close(); draw(); };
  }

  /* ---------- 📄 an annual or sustainability report read in ----------
     Company details and the year's achievements come in freely. Every other figure is year-specific: it is never ticked for you, and when the
     document's year is not the reporting year it comes in only after a signed confirmation (the same typed signature as change control).
     The document itself is filed in the Sustainability vault as evidence. */
  var ANN_CO = [['name', 'Organisation name'], ['reg', 'Registration number'], ['industry', 'Industry sector'], ['country', 'Main country'], ['currency', 'Currency'], ['listing', 'Listing'], ['boundary', 'Consolidation approach'], ['entities', 'Entities and sites'], ['about', 'What the organisation does'], ['tagline', 'Tagline'], ['website', 'Website'], ['phone', 'Main phone'], ['address', 'Address'], ['contact', 'Contact person'], ['contactRole', 'Contact job title'], ['contactEmail', 'Contact email']];
  var yearNo = function (s) { s = String(s || ''); var sl = s.match(/\b((?:19|20)\d{2})\s*[\/–-]\s*(\d{2})\b(?!\d)/); if (sl) return Number(sl[1].slice(0, 2) + sl[2]); var m = s.match(/(?:19|20)\d{2}(?!.*(?:19|20)\d{2})/); return m ? Number(m[0]) : null; };
  function annualModal(opt) {
    var ent = opt.create ? null : V.e, o0 = (ent && ent.org) || {}, file = null, R = null;
    M.modal('<h2>📄 Read an annual or sustainability report</h2><p class="muted" style="margin:4px 0 12px">Champ reads the company details and the year\'s achievements. Other figures (emissions, energy, people, governance) are offered too, but only for the year the document covers: you tick each one, and figures from another year need your signature. The document is filed in the Sustainability vault as evidence.</p>' +
      '<div class="esg-imp-drop"><button class="btn btn-gold" type="button" id="anPick">Choose a PDF or Word file</button><input type="file" id="anFile" accept=".pdf,.docx,.txt" hidden><span class="muted" id="anName">annual report, sustainability report or integrated report</span></div>' +
      '<div id="anBody"></div><div class="actions" style="justify-content:flex-end"><button class="btn" data-close type="button">Cancel</button><button class="btn btn-gold" id="anGo" type="button" hidden>' + (opt.create ? 'Create the report with the ticked items' : 'Add the ticked items') + '</button></div>');
    var B = function () { return $('#anBody'); };
    $('#anPick').onclick = function () { $('#anFile').click(); };
    $('#anFile').onchange = function () { file = this.files[0]; if (!file) return; $('#anName').textContent = file.name; B().innerHTML = '<p class="ask-think" style="margin:12px 0">Reading the document…</p>';
      M.readDoc(file, function (k, n) { var b = B(); if (b && n > 3) b.innerHTML = '<p class="ask-think" style="margin:12px 0">Reading page ' + k + ' of ' + n + '…</p>'; }).then(function (x) {
        if (B()) B().innerHTML = '<p class="ask-think" style="margin:12px 0">✨ Champ is reading ' + esc(file.name) + ': the year it covers, the company, its achievements and its figures… (a long report takes a minute or two)</p>';
        bg({ mode: 'esgAnnual', text: annualPick(String(x.text || '')), file: file.name }, function (r) { R = r; show(); }, function (e) { if (B()) B().innerHTML = '<div class="esg-gaps" style="margin:12px 0">' + esc(e.message) + '</div>'; });
      }).catch(function (e) { B().innerHTML = '<div class="esg-gaps" style="margin:12px 0">' + esc(e.message) + '</div>'; }); };
    var target = function () { var t = $('#anYear'); return t ? t.value.trim() : (o0.year || ''); }, mismatch = function () { var a = yearNo(R.year), b = yearNo(target()); return !!(a && b && a !== b) || !a; };
    function show() {
      var co = R.company || {}, rows = ANN_CO.filter(function (f) { return co[f[0]]; });
      var ach = (R.achievements || []), had = ((ent && ent.achieve) || []).map(function (x) { return String(x.what || '').toLowerCase(); });
      B().innerHTML = '<div class="esg-gaps esg-rule" style="margin:12px 0"><b>' + esc(R.kind || 'Report') + (R.year ? ' for ' + esc(R.year) : ', year unclear') + '</b>' + (R.evidence ? ': “' + esc(R.evidence) + '”' : '') +
          '<div class="row" style="gap:10px;margin-top:8px;align-items:center"><label style="margin:0">Reporting year of this ESG report <input id="anYear" maxlength="20" style="width:110px" value="' + esc(o0.year || opt.year || R.year || '') + '"' + (ent ? ' disabled' : '') + '></label></div></div>' +
        '<div id="anWarn"></div>' +
        (rows.length ? '<h3 style="margin:14px 0 6px">Company details</h3><table class="tbl esg-tbl"><tbody>' + rows.map(function (f) { var now = o0[f[0]], v = co[f[0]]; return '<tr><td><input type="checkbox" data-anco="' + f[0] + '"' + (String(now || '') === String(v) ? '' : ' checked') + '></td><td><b>' + esc(f[1]) + '</b></td><td class="muted">' + esc(now == null || now === '' ? '–' : String(now)).slice(0, 160) + '</td><td>' + esc(String(v)).slice(0, 300) + '</td></tr>'; }).join('') + '</tbody></table>' : '') +
        (ach.length ? '<h3 style="margin:14px 0 6px">Achievements in ' + esc(R.year || 'the year') + '</h3><table class="tbl esg-tbl"><tbody>' + ach.map(function (x, i) { var dup = had.indexOf(String(x.what).toLowerCase()) >= 0; return '<tr><td><input type="checkbox" data-anach="' + i + '"' + (dup ? '' : ' checked') + '></td><td><span class="pill">' + esc(x.pillar) + '</span></td><td><b>' + esc(x.what) + '</b>' + (x.result ? '<div class="muted" style="font-size:12px">' + esc(x.result) + '</div>' : '') + (dup ? '<div class="muted" style="font-size:11.5px">Already in the register</div>' : '') + '</td></tr>'; }).join('') + '</tbody></table><p class="muted" style="font-size:12px;margin:4px 0 0">Each is dated ' + esc(R.year || 'with the document\'s year') + ' in the Achievements register.</p>' : '') +
        ((R.indicators || []).length ? '<h3 style="margin:14px 0 6px">Figures for ' + esc(R.year || 'an unclear year') + ' <small class="muted">(not ticked for you: tick only what applies to this report)</small></h3><div class="tbl-wrap" style="max-height:34vh;overflow:auto"><table class="tbl esg-tbl"><thead><tr><th></th><th>Field</th><th>Now</th><th>In the document</th></tr></thead><tbody>' +
          R.indicators.map(function (x, i) { var sec = x.field.split('.')[0], k = x.field.split('.')[1], now = ((ent && ent[sec]) || {})[k]; return '<tr><td><input type="checkbox" data-anind="' + i + '"></td><td><b>' + esc(x.label) + '</b><div class="muted" style="font-size:11.5px">' + esc(x.section) + '</div></td><td>' + esc(now == null ? '–' : String(now)) + '</td><td><b>' + esc(String(x.value)) + '</b> ' + esc(x.unit || '') + (x.quote ? '<div class="muted" style="font-size:11.5px">“' + esc(x.quote).slice(0, 220) + '”</div>' : '') + '</td></tr>'; }).join('') + '</tbody></table></div>' : '') +
        ((R.warnings || []).length ? '<div class="esg-gaps" style="margin:10px 0"><b>Champ noticed</b><ul>' + R.warnings.map(function (w) { return '<li>' + esc(w) + '</li>'; }).join('') + '</ul></div>' : '') +
        '<div id="anSign"></div><p class="muted" style="font-size:12px;margin:10px 0 0">🗄 ' + esc(file.name) + ' will be filed in the Sustainability vault (Published reports) as evidence' + (R.year ? ' for ' + esc(R.year) : '') + '.</p>';
      $('#anGo').hidden = false;
      var sync = function () { var mm = mismatch(), n = document.querySelectorAll('[data-anind]:checked').length;
        $('#anWarn').innerHTML = mm ? '<div class="esg-gaps" style="margin:8px 0">⚠ <b>The years do not match.</b> The document covers ' + esc(R.year || 'an unclear year') + ' and this ESG report is for ' + esc(target() || 'a year not yet set') + '. Company details and achievements can still come in. Figures from ' + esc(R.year || 'that year') + ' describe a different year: use them only as a starting point, and sign below to take them.</div>' : '';
        $('#anSign').innerHTML = mm && n ? '<div class="form" style="margin-top:12px;border-top:1px solid var(--line,#ddd);padding-top:10px"><label>Name<input id="anBy" maxlength="80" value="' + esc(((M.me || {}).name) || '') + '"></label><label>Role<input id="anRole" maxlength="80" placeholder="e.g. Lead consultant"></label>' +
          '<label class="full">Signature <small class="muted">(type your full name)</small><input id="anSig" maxlength="80" class="cr-sigin" autocomplete="off"></label>' +
          '<label class="full cr-chk"><input type="checkbox" id="anOk"> <span><b>I take ' + pl(n, 'figure') + ' from the ' + esc(R.year || 'document') + ' report into the ' + esc(target() || '') + ' ESG report.</b> They will be checked and replaced with this year\'s data before publication.</span></label></div>' : ''; };
      document.querySelectorAll('[data-anind]').forEach(function (x) { x.onchange = sync; }); var Y = $('#anYear'); if (Y) Y.oninput = sync; sync();
      $('#anGo').onclick = apply;
    }
    function apply() {
      var go = this, mm = mismatch(), inds = [].slice.call(document.querySelectorAll('[data-anind]:checked')).map(function (cb) { return R.indicators[+cb.getAttribute('data-anind')]; }), sign = '';
      if (mm && inds.length) { var by = ($('#anBy').value || '').trim(), sig = ($('#anSig').value || '').trim();
        if (!by) return toast('Type your name to take figures from another year', true);
        if (sig.toLowerCase() !== by.toLowerCase()) return toast('The signature must be your full name, as typed in Name', true);
        if (!$('#anOk').checked) return toast('Tick the confirmation to take figures from another year', true);
        sign = '; ' + pl(inds.length, 'figure') + ' from ' + (R.year || 'another year') + ' taken into ' + target() + ', signed by ' + by + (($('#anRole').value || '').trim() ? ', ' + $('#anRole').value.trim() : ''); }
      var co = {}; document.querySelectorAll('[data-anco]:checked').forEach(function (cb) { var k = cb.getAttribute('data-anco'); co[k] = R.company[k]; });
      var ach = [].slice.call(document.querySelectorAll('[data-anach]:checked')).map(function (cb) { var x = R.achievements[+cb.getAttribute('data-anach')]; return { pillar: x.pillar, area: '', what: x.what, result: x.result, metric: x.metric, unit: x.unit, prev: x.prev, now: x.now, status: 'Done', when: R.year || '', story: '', photos: [] }; });
      go.disabled = true;
      var start = opt.create ? api('esgCreate', { name: co.name || (R.company || {}).name || '', year: target(), industry: co.industry || '', country: co.country || '', currency: co.currency || undefined }).then(function (d) { return load(d.entity.id); }) : Promise.resolve();
      start.then(function () {
        var e = V.e, parts = {}, n = 0; e.org = e.org || {};
        Object.keys(co).forEach(function (k) { if (k === 'name' && !opt.create && e.org.name) return; e.org[k] = co[k]; parts.org = 1; n++; });
        if (!mm && R.periodEnd && !e.org.to) { e.org.to = R.periodEnd; parts.org = 1; }
        if (ach.length) { e.achieve = (e.achieve || []).concat(ach); parts.achieve = 1; n += ach.length; }
        var byId = {}; SC.fields.forEach(function (f) { byId[f.id] = f; });
        inds.forEach(function (x) { var f = byId[x.field]; if (!f) return; var v = toVal(f, x.value); if (v == null) return; var sec = x.field.split('.')[0], k = x.field.split('.')[1]; e[sec] = e[sec] || {}; e[sec][k] = v; parts[sec] = 1; n++; });
        var S = q(V.id); S.ent = e; Object.keys(parts).forEach(function (k) { S.parts[k] = 1; }); S.source = file.name + ' (' + (R.kind || 'report') + ', ' + (R.year || 'year unclear') + ')' + sign;
        return saveNow(V.id).then(function () { return n; });
      }).then(function (n) {
        toast('Added ' + pl(n, 'item') + ' from ' + file.name + '. Filing it in the Sustainability vault…');
        if (M.closeModal) M.closeModal(); else { var m = document.getElementById('modal'); if (m && m.close) m.close(); }
        if (opt.create) location.hash = '#esg/' + V.id + '/org'; else draw();
        return annualToVault(file, R, V.e).then(function () { toast('🗄 ' + file.name + ' is in the Sustainability vault as evidence'); }, function (e) { toast('Not filed in the vault: ' + e.message, true); });
      }).catch(function (e) { go.disabled = false; if (!e.shown) fail(e); });
    }
  }
  // a long report cut down here, in the browser: the AI job accepts at most about 250 KB, so only the opening pages (profile, year, chair's letter)
  //  and the paragraphs with ESG figures are sent, about 90,000 characters in all, and never more than 200 KB
  function annualPick(t) {
    var cap = 90000; if (t.length <= cap) return t;
    var want = /sustainab|emission|scope [123]|tco2|greenhouse|energy|electric|fuel|renewable|water|waste|employee|workforce|headcount|women|gender|safety|injur|ltifr|fatalit|training|board|director|independent|corruption|whistle|achiev|highlight|milestone|award|certif|revenue|turnover|financial year|year ended/i;
    var out = [t.slice(0, 20000)], n = 20000;
    t.slice(20000).split(/\n{2,}|\[page \d+\]/).forEach(function (p) { if (n >= cap || !want.test(p) || !/\d/.test(p)) return; p = p.trim().slice(0, 2000); out.push(p); n += p.length + 2; });
    var s0 = out.join('\n\n'); while (new Blob([s0]).size > 200000) s0 = s0.slice(0, Math.floor(s0.length * 0.85));
    return s0;
  }
  // 🗄 the source document, filed under the year it reports on (its own year, not the reporting year it was used for)
  function annualToVault(file, R, e) {
    var o = (e && e.org) || {}, key = orgKey(o.name); if (!key) return Promise.reject(new Error('the organisation has no name yet'));
    var yr = yearNo(R.year), period = R.periodEnd ? R.periodEnd.slice(0, 7) : yr ? yr + '-' + (/^(0[1-9]|1[0-2])$/.test(String((o.to || '').slice(5, 7))) ? o.to.slice(5, 7) : '12') : new Date().toISOString().slice(0, 7);
    return api('esgVaultOpen', { key: key, name: o.name }).then(function () { return api('esgVaultUrl', { key: key, name: file.name }); }).then(function (u) {
      if (u && u.r2) return fetch(u.url, { method: 'PUT', headers: { 'Content-Type': file.type || 'application/octet-stream' }, body: file }).then(function (x) { if (!x.ok) throw new Error('upload ' + x.status); return { r2Key: u.key }; });
      if (file.size > 3.5 * 1024 * 1024) throw new Error('the file is over 3.5 MB and file storage (R2) is not set up');
      return new Promise(function (res, rej) { var rd = new FileReader(); rd.onload = function () { res({ file: String(rd.result).replace(/^data:[^,]*,/, '') }); }; rd.onerror = rd.onabort = function () { rej(new Error('the file could not be read')); }; rd.readAsDataURL(file); });
    }).then(function (st) { return api('esgVaultAdd', { key: key, period: period, folder: 'reports', name: file.name, type: file.type, size: file.size, r2Key: st.r2Key || '', file: st.file || '', replace: true, reportId: e.id,
      tags: [o.name || '', R.year || '', R.kind || 'Annual report', 'Source document'].filter(Boolean), note: 'Source document read into the ' + (o.year || '') + ' ESG report' + (R.year ? '; it covers ' + R.year : '') }); });
  }

  // an email or web address with commas where the dots belong ("harbour,com,sg") is printed with dots
  var webFix = function (w) { w = String(w || '').trim(); return /[a-z0-9],(com|net|org|co|gov|edu|sg|my|au|uk|io|nz|in|id)\b/i.test(w) && !/\s/.test(w) ? w.replace(/,/g, '.') : w; };
  /* ---------- 🔗 client form: private links for the client to fill in its own data (netlify/lib/esg-clientform.mjs; the form: /client.html) ----------
     Submit pulls it straight into this report and the vault. A value it replaced is kept here and can be put back. */
  function clientForms() {
    var LL = {}, eid = V.id, link = function (t) { return location.origin + '/client.html#t=' + t; }, PT = [], fresh = {};
    var inDays = function (n) { return new Date(Date.now() + n * 864e5).toISOString().slice(0, 10); };
    // 📅 how the link stands against its due date
    var dueTag = function (r) { if (!r.due) return '<span class="muted">No due date</span>'; var d = Math.round((new Date(r.due + 'T00:00:00Z') - new Date(new Date().toISOString().slice(0, 10) + 'T00:00:00Z')) / 864e5), on = dt(r.due);
      if (r.status === 'submitted') { var sd = Math.round((new Date(r.due + 'T23:59:59Z') - r.submitted) / 864e5); return '<span class="pill" style="background:#e3f4ec;color:#0f7a5c">✓ Submitted ' + (sd >= 0 ? 'on time' : Math.abs(sd) + ' day' + (Math.abs(sd) === 1 ? '' : 's') + ' late') + ' (due ' + on + ')</span>'; }
      return d < 0 ? '<span class="pill" style="background:#fde8e6;color:#b42318">⚠ Overdue by ' + (-d) + ' day' + (d === -1 ? '' : 's') + ' (due ' + on + ')</span>' : '<span class="pill" style="background:' + (d <= 3 ? '#fff6e0;color:#8a5a00' : '#eef4f2;color:#33524a') + '">Due ' + on + (d === 0 ? ', today' : ', in ' + d + ' day' + (d === 1 ? '' : 's')) + '</span>'; };
    var stName = { sent: 'Sent, not opened', draft: 'Being filled in', returned: 'Reopened for changes', submitted: 'Submitted and pulled in' };
    var copyBox = function (t) { return '<div class="row" style="gap:6px;margin:8px 0"><input readonly value="' + esc(link(t)) + '" style="flex:1;font-size:12.5px" onclick="this.select()"><button class="btn btn-sm btn-gold" type="button" data-cfcopy="' + esc(link(t)) + '">Copy link</button></div><p class="muted" style="font-size:12px;margin:0 0 6px">Shown once: copy it now and send it to the client. Anyone with the link can fill in the form, so send it only to the client; a new link stops the old one.</p>'; };
    function draw() {
      api('esgCfList', { esg: eid }).then(function (d) { if (V.id !== eid) return; PT = d.parts || []; var L = d.requests || [];
        M.modal('<h2>🔗 Client forms</h2><p class="muted" style="margin:4px 0 12px">A private link for ' + esc((V.e.org || {}).name || 'the client') + ' to fill in its own ESG data, monthly figures, achievements and evidence. Several people or departments can use one link; each answer shows who gave it. When they submit, everything goes straight into this report and the Sustainability vault.</p>' +
          '<details' + (L.length ? '' : ' open') + ' class="card" style="padding:10px 14px;margin:0 0 12px"><summary><b>＋ New link</b></summary><div class="form" style="margin-top:10px"><label>Who it is for<input id="cfL" maxlength="120" placeholder="e.g. BCC sustainability team, or HR department"></label><label>Their email <small class="muted">(several: separate with commas)</small><input id="cfE" maxlength="300" placeholder="e.g. sustainability@client.com"></label><label>Due date<input id="cfD" type="date" value="' + inDays(21) + '"></label>' +
          '<label>Year of monthly figures<input id="cfY" maxlength="6" value="' + esc(String((V.e.org || {}).year || '').replace(/\D/g, '').slice(0, 4) || new Date().getFullYear()) + '"></label><label class="full">Message on the form (optional)<textarea id="cfN" maxlength="800" rows="2" placeholder="e.g. Please complete by 15 January. Call Krishnan on +60 … with any questions."></textarea></label>' +
          '<fieldset class="full" style="border:1px solid var(--line,#ddd);border-radius:10px;padding:8px 12px"><legend>Parts they fill in <button type="button" class="btn btn-sm" id="cfAll" style="margin-left:6px">All</button> <button type="button" class="btn btn-sm" id="cfNone">None</button></legend><div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(230px,1fr));gap:4px 12px">' +
          PT.map(function (p) { return '<label class="cr-chk" style="margin:0"><input type="checkbox" data-cfp="' + p.id + '" checked> <span>' + esc(p.title) + '</span></label>'; }).join('') + '</div></fieldset><div class="full"><button class="btn btn-gold" id="cfGo" type="button">Create the link</button></div></div></details>' +
          (L.length ? L.map(function (r) { LL[r.id] = r; var a = r.applied, ppl = Object.keys(r.people || {});
            return '<div class="card" style="margin:0 0 10px;padding:12px 14px"><div class="row" style="gap:8px;align-items:baseline"><b>' + esc(r.label) + '</b><span class="pill">' + esc(stName[r.status] || r.status) + '</span><span class="sp"></span><small class="muted">FY' + esc(r.fy) + ' · ' + r.parts.length + ' parts · created ' + dt(new Date(r.created).toISOString().slice(0, 10)) + '</small></div>' +
              '<div class="row" style="gap:8px;align-items:center;margin:6px 0;flex-wrap:wrap">' + dueTag(r) + '<button class="btn btn-sm" type="button" data-cfdue="' + r.id + '">Change due date</button>' + (r.email ? '<small class="muted">' + esc(r.email) + '</small>' : '') + '</div>' +
              ((r.emails || []).length ? '<div class="muted" style="font-size:12px">✉ ' + r.emails.slice(-3).map(function (m) { return (m.kind === 'reminder' ? 'Reminder' : 'Request') + (m.manual ? ' (from your email)' : '') + ' to ' + esc(m.to) + ', ' + new Date(m.at).toLocaleDateString('en-AU', { day: 'numeric', month: 'short' }); }).join(' · ') + '</div>' : '') +
              (fresh[r.id] ? copyBox(fresh[r.id]) : '') +
              '<div class="muted" style="font-size:12.5px;margin:6px 0">' + (r.saved ? 'Last saved ' + new Date(r.saved).toLocaleString() + '. ' : 'Not opened yet. ') + r.progress + ' entries' + (ppl.length ? ', from ' + esc(ppl.map(function (n) { return n + (r.people[n].d ? ' (' + r.people[n].d + ')' : ''); }).join(', ')) : '') + '. Parts done: ' + (r.done.length ? esc(r.done.map(function (x) { return (PT.filter(function (p) { return p.id === x; })[0] || { title: x }).title; }).join(', ')) : 'none yet') + '.</div>' +
              (Object.keys(r.live || {}).length && !a ? '<div class="esg-gaps esg-rule" style="margin:6px 0"><b>⚡ Already in the console, part by part:</b> ' + Object.keys(r.live).map(function (p) { return esc((PT.filter(function (x) { return x.id === p; })[0] || { title: p }).title) + ' (' + new Date(r.live[p].at).toLocaleString('en-AU', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' }) + ', ' + esc(r.live[p].by) + ')'; }).join('; ') + '</div>' : '') +
              (a ? '<div class="esg-gaps esg-rule" style="margin:6px 0"><b>Pulled into the console</b> ' + new Date(a.at).toLocaleString() + ' (submitted by ' + esc(a.by) + '): ' + a.fields + ' answers, ' + a.months + ' monthly figures, ' + a.achievements + ' achievements, ' + a.files + ' files.</div>' : '') +
              (r.replaced.length ? '<details style="margin:6px 0"><summary><b>' + r.replaced.length + ' value' + (r.replaced.length === 1 ? '' : 's') + ' the client replaced</b> (yours is kept here)</summary><table class="tbl esg-tbl"><thead><tr><th>Field</th><th>Was</th><th>Client</th><th></th></tr></thead><tbody>' +
                r.replaced.map(function (x, i) { return '<tr><td>' + esc(x.label) + '</td><td>' + esc(String(x.ours)).slice(0, 120) + '</td><td>' + esc(String(x.theirs)).slice(0, 120) + '</td><td><button class="btn btn-sm" type="button" data-cfrest="' + r.id + '|' + x.i + '">Put back ours</button></td></tr>'; }).join('') + '</tbody></table></details>' : '') +
              '<div class="row" style="gap:6px;flex-wrap:wrap">' + (r.status !== 'submitted' ? '<button class="btn btn-sm btn-gold" type="button" data-cfmail="' + r.id + '|' + ((r.emails || []).length ? 'reminder' : 'request') + '">' + ((r.emails || []).length ? '✉ Send a reminder' : '✉ Email the link') + '</button>' : '') + (r.status === 'submitted' ? '<button class="btn btn-sm" type="button" data-cfre="' + r.id + '">Reopen for changes</button>' : '') + '<button class="btn btn-sm" type="button" data-cfnew="' + r.id + '">New link</button><button class="btn btn-sm" type="button" data-cfdel="' + r.id + '">Delete</button></div></div>'; }).join('') : '') +
          '<div class="actions" style="justify-content:flex-end"><button class="btn" data-close type="button">Close</button></div>');
        bind();
      }).catch(fail);
    }
    function bind() {
      document.querySelectorAll('[data-cfcopy]').forEach(function (b) { b.onclick = function () { var u = b.getAttribute('data-cfcopy'); (navigator.clipboard ? navigator.clipboard.writeText(u) : Promise.reject()).then(function () { toast('Link copied'); }, function () { toast('Select the link and copy it'); }); }; });
      if ($('#cfAll')) $('#cfAll').onclick = function () { document.querySelectorAll('[data-cfp]').forEach(function (c) { c.checked = true; }); };
      if ($('#cfNone')) $('#cfNone').onclick = function () { document.querySelectorAll('[data-cfp]').forEach(function (c) { c.checked = false; }); };
      if ($('#cfGo')) $('#cfGo').onclick = function () { var b = this, parts = [].slice.call(document.querySelectorAll('[data-cfp]:checked')).map(function (c) { return c.getAttribute('data-cfp'); }); b.disabled = true;
        api('esgCfCreate', { esg: eid, label: $('#cfL').value.trim(), email: $('#cfE').value.trim(), fy: $('#cfY').value.trim(), note: $('#cfN').value.trim(), due: $('#cfD').value, parts: parts }).then(function (d) { fresh[d.request.id] = d.token; toast('Link created: copy it, or email it'); if (d.request.email) compose(d.request, 'request'); else draw(); }, function (e) { b.disabled = false; fail(e); }); };
      document.querySelectorAll('[data-cfnew]').forEach(function (b) { b.onclick = function () { var id = b.getAttribute('data-cfnew'); if (!confirm('Make a new link? The old one stops working at once.')) return; api('esgCfRelink', { esg: eid, id: id }).then(function (d) { fresh[id] = d.token; draw(); }, fail); }; });
      document.querySelectorAll('[data-cfdel]').forEach(function (b) { b.onclick = function () { if (!confirm('Delete this link? It stops working; what was already pulled into the console stays.')) return; api('esgCfDelete', { esg: eid, id: b.getAttribute('data-cfdel') }).then(draw, fail); }; });
      document.querySelectorAll('[data-cfre]').forEach(function (b) { b.onclick = function () { var m = prompt('Message for the client (what to check or add):', 'Please check and complete your answers.'); if (m == null) return; api('esgCfReopen', { esg: eid, id: b.getAttribute('data-cfre'), msg: m }).then(function () { toast('Reopened: the client can change it and submit again'); draw(); }, fail); }; });
      document.querySelectorAll('[data-cfmail]').forEach(function (b) { b.onclick = function () { var p = b.getAttribute('data-cfmail').split('|'); compose(LL[p[0]], p[1]); }; });
      document.querySelectorAll('[data-cfdue]').forEach(function (b) { b.onclick = function () { var r = LL[b.getAttribute('data-cfdue')], d = prompt('Due date (YYYY-MM-DD):', r.due || inDays(14)); if (d == null) return; if (d && !/^\d{4}-\d{2}-\d{2}$/.test(d)) return toast('Use the form 2027-01-15', true); api('esgCfDue', { esg: eid, id: r.id, due: d }).then(draw, fail); }; });
      document.querySelectorAll('[data-cfrest]').forEach(function (b) { b.onclick = function () { var p = b.getAttribute('data-cfrest').split('|'); b.disabled = true; api('esgCfRestore', { esg: eid, id: p[0], idx: +p[1] }).then(function () { toast('Put back'); return load(eid); }).then(draw, function (e) { b.disabled = false; fail(e); }); }; });
    }
    // ✉ the email: to the addresses on file (editable), with the due date, and the link as a button; the client's form shows the due date too
    function compose(r, kind) {
      var o = V.e.org || {}, org = o.name || 'your organisation', me = (M.me && M.me.name) || 'Your GKH consultant', due = r.due || inDays(21), fy = 'FY' + r.fy, rem = kind === 'reminder';
      var dueTxt = function (d) { return d ? new Date(d + 'T00:00:00Z').toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }) : ''; };
      var subj = rem ? 'Reminder: ' + org + ' ESG data for ' + fy + ', due ' + dueTxt(due) : org + ': ESG and sustainability data for ' + fy + ' (due ' + dueTxt(due) + ')';
      var msg = rem ? 'Dear ' + (r.label || 'colleagues') + ',\n\nA friendly reminder that the ' + fy + ' ESG and sustainability data for ' + org + ' is due on ' + dueTxt(due) + '. ' + (r.progress ? 'Thank you for the ' + r.progress + ' entries made so far: please complete the remaining parts and press Submit.' : 'The form has not been started yet.') + '\n\nYour form: {link}\n\nYour answers save as you type, so you can stop and come back at any time. Several colleagues can use the same link, each for their own part.\n\nIf anything is unclear, reply to this email and we will help.\n\nKind regards,\n' + me + '\nGKH Global Knowledge House'
        : 'Dear ' + (r.label || 'colleagues') + ',\n\nAs part of preparing ' + org + '\'s ' + fy + ' ESG and sustainability report, please fill in your organisation\'s data using the private form below. It covers your organisation details, emissions and energy, water and waste, people and safety, governance, monthly figures from your bills and records, this year\'s achievements, and supporting evidence (bills, policies, certificates).\n\nYour form: {link}\n\nHow it works:\n- Your answers save as you type, so you can stop and come back at any time.\n- Several colleagues can use the same link, each for their own part (for example HR for people and safety, Facilities for energy and water). Each person enters their name, so we know whom to ask.\n- Press the ? beside a question for what it means. Leave blank what you do not know.\n- Mark each part as done, then press Review and submit when everything is in.\n\nPlease submit by ' + dueTxt(due) + '.\n\nIf anything is unclear, reply to this email and we will help.\n\nKind regards,\n' + me + '\nGKH Global Knowledge House';
      M.modal('<h2>✉ ' + (rem ? 'Send a reminder' : 'Email the link') + '</h2><div class="form"><label class="full">To <small class="muted">(several: separate with commas)</small><input id="cmTo" maxlength="300" value="' + esc(r.email || '') + '"></label><label>Due date<input id="cmDue" type="date" value="' + esc(due) + '"></label><label class="full">Subject<input id="cmS" maxlength="200" value="' + esc(subj) + '"></label>' +
        '<label class="full">Message <small class="muted">({link} becomes the form\'s link, wherever you put it; the link also goes in as a button at the end, with the due date)</small><textarea id="cmM" rows="14" maxlength="6000">' + esc(msg) + '</textarea></label></div>' +
        (fresh[r.id] ? '' : '<p class="esg-gaps" style="margin:8px 0">A new link goes in this email. The link copied earlier stops working once you open or send this email, so the client should use the one in it.</p>') +
        '<p class="muted" style="font-size:12.5px;margin:10px 0 4px">Send it yourself from your own email (nothing to set up): Champ opens a new email with everything filled in, including the link, for you to check and send.</p>' +
        '<div class="row" style="gap:6px;flex-wrap:wrap;margin-bottom:8px"><button class="btn btn-gold" type="button" data-cmapp="mailto">✉ Open in my email app</button><button class="btn" type="button" data-cmapp="gmail">Open in Gmail</button><button class="btn" type="button" data-cmapp="outlook">Open in Outlook</button><button class="btn" type="button" data-cmapp="copy">Copy the email</button></div>' +
        '<div class="actions" style="justify-content:space-between"><button class="btn" type="button" id="cmBack">Back</button><button class="btn" type="button" id="cmGo" title="Champ sends it for you through Resend (needs Resend set up)">Send from Champ</button></div>');
      $('#cmDue').onchange = function () { var d = this.value, sb = $('#cmS'), mm = $('#cmM'), was = dueTxt(due); if (!d) return; sb.value = sb.value.split(was).join(dueTxt(d)); mm.value = mm.value.split(was).join(dueTxt(d)); due = d; };
      $('#cmBack').onclick = function () { draw(); };
      // your own email app: Thunderbird, Outlook or Apple Mail (whichever opens email links), Gmail or Outlook on the web, or copy and paste
      document.querySelectorAll('[data-cmapp]').forEach(function (b) { b.onclick = function () {
        var how = b.getAttribute('data-cmapp'), win = how === 'gmail' || how === 'outlook' ? window.open('', '_blank') : null; b.disabled = true;
        api('esgCfEmail', { esg: eid, id: r.id, to: $('#cmTo').value, subject: $('#cmS').value, message: $('#cmM').value, due: $('#cmDue').value, kind: kind, token: fresh[r.id] || '', origin: location.origin, manual: true }).then(function (d) {
          b.disabled = false; if (d.token) fresh[r.id] = d.token; var to = d.to, su = d.subject, tx = d.text, enc = encodeURIComponent;
          if (how === 'mailto') location.href = 'mailto:' + to.split(',').map(enc).join(',') + '?subject=' + enc(su) + '&body=' + enc(tx);
          else if (how === 'gmail') win.location = 'https://mail.google.com/mail/?view=cm&fs=1&to=' + enc(to) + '&su=' + enc(su) + '&body=' + enc(tx);
          else if (how === 'outlook') win.location = 'https://outlook.office.com/mail/deeplink/compose?to=' + enc(to) + '&subject=' + enc(su) + '&body=' + enc(tx);
          else (navigator.clipboard ? navigator.clipboard.writeText('To: ' + to + '\nSubject: ' + su + '\n\n' + tx) : Promise.reject()).then(function () { toast('Copied: paste it into a new email'); }, function () { toast('Your browser blocked copying', true); });
          if (how !== 'copy') toast('Your email opened with everything filled in: check it and press Send there');
        }, function (e) { b.disabled = false; if (win) win.close(); fail(e); }); }; });
      $('#cmGo').onclick = function () { var b = this; b.disabled = true;
        api('esgCfEmail', { esg: eid, id: r.id, to: $('#cmTo').value, subject: $('#cmS').value, message: $('#cmM').value, due: $('#cmDue').value, kind: kind, token: fresh[r.id] || '', origin: location.origin }).then(function (d) {
          if (d.token) fresh[r.id] = d.token; toast('✉ Sent to ' + d.sent + ' address' + (d.sent === 1 ? '' : 'es')); draw(); }, function (e) { b.disabled = false; fail(e); }); };
    }
    draw();
  }

  /* ---------- 📊 overview ---------- */
  function overview() {
    var c = V.calc, e = V.e, em = c.em, std = e.std || [];
    var miss = c.filled.filter(function (f) { return f.n === 0; });
    return '<div class="esg-ov">' +
      '<div class="card"><h3>ESG scorecard</h3><div class="esg-score"><div class="esg-ring" style="--p:' + c.esg + ';--c:var(--rag-' + rag(c.esg) + ', #2E9E6A)"><b>' + c.esg + '</b><small>ESG score</small></div><div style="flex:1">' + meter([['Environment', c.env.score, 100], ['Social', c.soc.score, 100], ['Governance', c.gov.score, 100]]) +
        '<p class="muted" style="font-size:12px;margin:6px 0 0">' + esc(c.method) + ': transparent points for what is measured, managed and achieved (see Records).</p></div></div></div>' +
      '<div class="card"><h3>Emissions</h3><div class="esg-big"><b>' + nf(em.total) + '</b><span>tCO2e total footprint</span></div>' + bars([['Scope 1', em.s1t], ['Scope 2', em.s2loc], ['Scope 3', em.s3t]].filter(function (x) { return x[1] != null; }), 't') +
        (c.avoid.total ? '<div class="esg-avoid-note">🌱 <b>' + tco(c.avoid.total) + '</b> avoided by your solutions (' + tco(c.avoid.delivered) + ' delivered), reported separately, not netted</div>' : '') + '</div>' +
      '<div class="card"><h3>Report readiness</h3>' + (std.length ? bars(std.map(function (s) { return [stdShort(s), c.coverage[s] || 0]; }), '%') : '<p class="muted">Choose the standards you report to.</p>') + '<a class="btn btn-sm" href="#esg/' + esc(V.id) + '/standards">Standards and the disclosure index →</a></div>' +
      '<div class="card"><h3>Double materiality</h3>' + matrix() + '<a class="btn btn-sm" href="#esg/' + esc(V.id) + '/material">Rate the topics →</a></div>' +
      '<div class="card esg-wide"><h3>What to do next</h3><ul class="esg-next">' + c.env.why.concat(c.soc.why, c.gov.why).slice(0, 8).map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') +
        miss.slice(0, 6).map(function (f) { var s = SC.sec[f.id]; return '<li>No data yet in <a href="#esg/' + esc(V.id) + '/' + f.id + '">' + esc(s.title) + '</a></li>'; }).join('') +
        (!(V.docs.statement || V.docs.report) ? '<li>When the data is in, let Champ write the <a href="#esg/' + esc(V.id) + '/statement">Sustainability Statement</a> or the <a href="#esg/' + esc(V.id) + '/report">ESG Report</a>.</li>' : '') + '</ul>' +
        '<h4 style="margin:14px 0 8px">Data completeness</h4><div class="esg-fill">' + c.filled.map(function (f) { var s = SC.sec[f.id]; return '<a href="#esg/' + esc(V.id) + '/' + f.id + '" class="esg-fill-' + f.pillar + '"><span>' + esc(s.title) + '</span><i><b style="width:' + Math.round(f.n / f.of * 100) + '%"></b></i><em>' + f.n + '/' + f.of + '</em></a>'; }).join('') + '</div></div></div>';
  }
  var MXR = ['Not rated', 'Low', 'Medium', 'High', 'Very high'];
  // the sector's topics and the organisation's own (＋ Add a topic), in the same shape: [key, name, pillar, description, refs…]
  function topicsAll() { return (SC.topicsFull || []).concat((V.e.matx || []).map(function (x) { return [x.id, x.name, x.pillar, x.desc || '', x.refs || '', '', '', 'own']; })); }
  function matPts() { var mat = V.e.mat || {}; return topicsAll().filter(function (t) { return mat[t[0]] && (mat[t[0]].imp || mat[t[0]].fin); }).map(function (t, i) { var m = mat[t[0]]; return { n: i + 1, t: t, imp: m.imp || 0, fin: m.fin || 0, both: m.imp >= 3 && m.fin >= 3 }; }); }
  function matrix(full) {   // impact (up) against financial (across): each rated topic a numbered dot in its pillar's colour, keyed below
    var pts = matPts(), pos = {}, X = function (v) { return 52 + (v + 0.5) * 54; }, Y = function (v) { return 262 - (v + 0.5) * 48; };
    var ticks = MXR.map(function (l, i) { return '<text class="mx-t" x="' + X(i) + '" y="276" text-anchor="middle">' + l + '</text><text class="mx-t" x="48" y="' + (Y(i) + 3) + '" text-anchor="end">' + l + '</text>'; }).join('');
    var grid = [1.5, 2.5, 3.5].map(function (v) { return '<path class="mx-g" d="M' + X(v) + ' 22V262M52 ' + Y(v) + 'H322"/>'; }).join('');
    var quad = '<text class="mx-q" x="318" y="32" text-anchor="end">Double material: leads the report</text><text class="mx-q" x="58" y="32">Impact material</text><text class="mx-q" x="318" y="254" text-anchor="end">Financially material</text><text class="mx-q" x="58" y="254">Monitor</text>';
    var cnt = {}; pts.forEach(function (p) { var q = p.fin + 'x' + p.imp; cnt[q] = (cnt[q] || 0) + 1; });
    var dots = pts.map(function (p) { var key = p.fin + 'x' + p.imp, k = pos[key] = (pos[key] || 0) + 1, n0 = cnt[key], cols = Math.min(n0, n0 > 6 ? 4 : 3), rows = Math.ceil(n0 / cols), dx = n0 > 6 ? 12 : 15, dy = Math.min(14, 40 / rows), c0 = (k - 1) % cols, r0 = Math.floor((k - 1) / cols);
      var x = X(p.fin) + (c0 - (cols - 1) / 2) * dx, y = Y(p.imp) + (r0 - (rows - 1) / 2) * dy, rr = Math.min(7, dy / 2 + 0.5, dx / 2 + 0.5);   // every dot stays inside its own rating cell
      return '<g><title>' + esc(p.n + '. ' + p.t[1] + ': impact ' + MXR[p.imp].toLowerCase() + ', financial ' + MXR[p.fin].toLowerCase()) + '</title><circle cx="' + x + '" cy="' + y + '" r="' + rr.toFixed(1) + '" class="md md-' + p.t[2] + '"/><text class="mx-n" x="' + x + '" y="' + (y + rr * 0.37).toFixed(1) + '" text-anchor="middle" style="font-size:' + (rr * 1.07).toFixed(1) + 'px">' + p.n + '</text></g>'; }).join('');
    var svg = '<svg class="esg-mx" viewBox="0 0 330 300" role="img" aria-label="Double materiality matrix"><rect x="' + X(2.5) + '" y="22" width="' + (322 - X(2.5)) + '" height="' + (Y(2.5) - 22) + '" class="mx-hot"/>' + grid + '<path d="M52 22v240h270" class="mx-ax"/>' + quad + ticks +
      '<text x="187" y="294" text-anchor="middle">Financial materiality (outside-in) →</text><text x="11" y="142" transform="rotate(-90 11 142)" text-anchor="middle">Impact materiality (inside-out) →</text>' + dots + '</svg>';
    var leg = '<div class="esg-leg"><span class="md-E">Environment</span><span class="md-S">Social</span><span class="md-G">Governance</span></div>';
    if (!pts.length) return svg + leg + '<p class="muted" style="font-size:12.5px">No topics rated yet. Rate each topic for impact and financial materiality to place it on the matrix.</p>';
    var key = !full ? '' : '<ol class="mx-key">' + pts.slice().sort(function (a, b) { return (b.both - a.both) || (b.imp + b.fin) - (a.imp + a.fin) || a.n - b.n; }).map(function (p) {
      return '<li><b class="md-' + p.t[2] + '">' + p.n + '</b><span>' + esc(p.t[1]) + (p.both ? ' <span class="pill md-' + p.t[2] + '">Double material</span>' : '') + '<small class="muted">Impact ' + MXR[p.imp].toLowerCase() + ' · financial ' + MXR[p.fin].toLowerCase() + '</small></span></li>'; }).join('') + '</ol>';
    return svg + leg + key;
  }
  // why double materiality sits at the centre of the work
  var MX_WHY = '<div class="esg-why"><b>Why double materiality matters</b><p>Every topic is judged two ways. <b>Impact materiality</b> (inside-out) asks how the organisation affects people and the planet. <b>Financial materiality</b> (outside-in) asks how a sustainability issue affects its cash flows, cost of capital and value. A topic that is significant either way is material. One that is significant both ways (the shaded corner) leads the report.</p>' +
    '<p>It is the core of what we do because it decides everything downstream: which data we gather, which targets and actions we set, and what the statement and report disclose. One assessment serves every framework. ESRS (CSRD) requires the double view, GRI covers the impact side, and IFRS S1/S2 and AASB S2 cover the financial side. It also gives the board a documented, evidence-based reason for what is in the report and what is left out, which is what assurers and investors look for.</p></div>';

  /* ---------- 📚 standards and the disclosure index ---------- */
  var WHERE = function (f) { if (f === 'mat') return 'material'; return f.split('.')[0]; };
  function standardsTab() {
    var e = V.e, std = e.std || [], c = V.calc;
    var card = function (s) { var on = std.indexOf(s.id) >= 0; return '<label class="esg-stdc' + (on ? ' on' : '') + '" data-std-search="' + esc((s.name + ' ' + (s.short || '') + ' ' + s.region + ' ' + s.kind + ' ' + s.note).toLowerCase()) + '"><input type="checkbox" data-std="' + s.id + '"' + (on ? ' checked' : '') + '><div><b>' + esc(s.name) + '</b><div class="esg-std-m"><span class="pill">' + esc(s.region) + '</span><span class="pill">' + esc(s.kind) + '</span>' + (c.coverage[s.id] != null ? '<span class="pill t-' + rag(c.coverage[s.id]) + '">' + c.coverage[s.id] + '% covered</span>' : '') + '</div><small class="muted">' + esc(s.note) + '</small></div></label>'; };
    // grouped by what the standard is for, with a search; a group with a chosen standard opens by itself
    var groups = (SC.stdGroups || ['Standards']).map(function (g0, gi) { var L = SC.standards.filter(function (s) { return (s.group || 'Standards') === g0 || (!SC.stdGroups && true); }), n = L.filter(function (s) { return std.indexOf(s.id) >= 0; }).length;
      return L.length ? '<details class="esg-stdg"' + (n || gi < 1 ? ' open' : '') + '><summary><b>' + esc(g0) + '</b> <span class="muted">' + L.length + ' standards' + (n ? ' · ' + n + ' chosen' : '') + '</span></summary><div class="esg-stds">' + L.map(card).join('') + '</div></details>' : ''; }).join('');
    var cards = '<div class="row" style="gap:10px;margin:0 0 10px"><input type="search" id="esgStdQ" placeholder="Search ' + SC.standards.length + ' standards: SBTi, ISO 14064, Green Star, Japan…" style="flex:1;min-width:220px"><span class="muted" style="font-size:13px">' + std.length + ' chosen</span></div>' + groups;
    var rows = []; std.forEach(function (s) { (V.cover[s] || []).forEach(function (d) { rows.push('<tr><td><b>' + esc(stdShort(s)) + '</b></td><td>' + esc(d.ref) + '</td><td>' + esc(d.title) + '</td><td><span class="pill t-' + (d.status === 'Reported' ? 'green' : d.status === 'Partly' ? 'amber' : 'red') + '">' + esc(d.status) + '</span></td><td>' + (d.status === 'Reported' ? '' : '<a href="#esg/' + esc(V.id) + '/' + WHERE(d.fields[0]) + '">Add data →</a>') + '</td></tr>'); }); });
    return '<div class="card"><h3 style="margin-top:0">The standards you report to</h3><p class="muted" style="font-size:13px;margin:0 0 12px">Pick every framework your organisation reports to or wants to align with. The statement, the report and the content index follow your choice. Status as checked in November 2026.</p>' + cards + '</div>' +
      '<div class="card"><h3 style="margin-top:0">Disclosure index</h3><p class="muted" style="font-size:13px;margin:0 0 10px">Each disclosure, and whether your data covers it. This becomes the content index at the back of the report.</p>' +
      (rows.length ? '<div class="tbl-wrap"><table class="tbl esg-tbl"><thead><tr><th>Standard</th><th>Reference</th><th>Disclosure</th><th>Status</th><th></th></tr></thead><tbody>' + rows.join('') + '</tbody></table></div>' : '<p class="muted">Choose a standard above.</p>') + '</div>';
  }
  // 🎯 material topics: 29 topics with their GRI and ESRS references, by pillar; each rated for impact and financial effect (double materiality),
  // with the kind of impact, the time horizon, who raised it and the response
  function materialTab() {
    var mat = V.e.mat || {}, R = ['–', 'Low', 'Medium', 'High', 'Very high'], sub = (V.subs || {}).material || 'E', sect = (SC.sectorTopics || {})[(V.e.org || {}).industry] || [];
    var sel = function (k, f, v) { return '<select data-mat="' + k + '" data-mf="' + f + '" aria-label="' + (f === 'imp' ? 'Impact' : 'Financial') + '">' + R.map(function (x, i) { return '<option value="' + i + '"' + (i === (v || 0) ? ' selected' : '') + '>' + x + '</option>'; }).join('') + '</select>'; };
    var L = topicsAll().filter(function (t) { return t[2] === sub; }).sort(function (a, b) { var x = sect.indexOf(a[0]), y = sect.indexOf(b[0]); return (x < 0 ? 99 : x) - (y < 0 ? 99 : y); }),   // the industry's usual topics first
       rated = function (p) { return topicsAll().filter(function (t) { return t[2] === p && mat[t[0]] && (mat[t[0]].imp || mat[t[0]].fin); }).length; };
    var rows = L.map(function (t) { var m = mat[t[0]] || {}, on = V.open.mat === t[0], star = sect.indexOf(t[0]) >= 0;
      return '<div class="esg-li esg-mt' + (on ? ' on' : '') + '"><div class="esg-mtr"><button type="button" class="esg-mtn" data-open="mat" data-id="' + t[0] + '" aria-expanded="' + on + '"><b>' + esc(t[1]) + '</b>' + (star ? ' <span class="pill t-amber" title="Usually material for ' + esc((V.e.org || {}).industry) + '">⭐ sector</span>' : '') + (t[7] === 'own' ? ' <span class="pill t-blue" title="Added by you">➕ own topic</span>' : '') + '<small class="muted">' + esc([t[4], t[5], t[6]].filter(Boolean).join(' · ')) + '</small></button>' +
        '<label class="esg-mts">Impact' + sel(t[0], 'imp', m.imp) + '</label><label class="esg-mts">Financial' + sel(t[0], 'fin', m.fin) + '</label><i class="esg-chev" aria-hidden="true">›</i></div>' +
        (on ? '<div class="esg-ed"><p class="muted" style="font-size:13px;margin:0 0 10px">' + esc(t[3]) + (t[7] === 'own' ? ' <button type="button" class="btn btn-sm" data-matx-ed="' + esc(t[0]) + '">✎ Edit topic</button> <button type="button" class="btn btn-sm" data-matx-del="' + esc(t[0]) + '">🗑 Remove topic</button>' : '') + '</p>' + (m.imp || m.fin || m.note || m.who || m.action || m.horizon || (m.kind || []).length ? (!(m.imp || m.fin) ? '<p class="muted" style="font-size:12.5px;margin:0 0 8px">Not rated now: the details below are kept, and the topic stays out of the matrix and the report until it is rated.</p>' : '') + '<div class="esg-form"><fieldset class="full esg-iro"><legend>Kind of impact, risk or opportunity</legend>' + SC.iroKinds.map(function (k0) { return '<label><input type="checkbox" data-matk="' + t[0] + '" value="' + esc(k0) + '"' + ((m.kind || []).indexOf(k0) >= 0 ? ' checked' : '') + '> ' + esc(k0) + '</label>'; }).join('') + '</fieldset>' +
          '<div class="row" style="justify-content:flex-end;margin:-4px 0 6px"><button type="button" class="btn btn-sm" data-matfill="' + esc(t[0]) + '">✨ Fill this topic with Champ</button></div><label>Time horizon<select data-mat="' + t[0] + '" data-mf="horizon"><option value="">–</option>' + SC.horizons.map(function (h) { return '<option' + (h === m.horizon ? ' selected' : '') + '>' + esc(h) + '</option>'; }).join('') + '</select></label><label>Raised by (stakeholders)<input data-mat="' + t[0] + '" data-mf="who" maxlength="200" value="' + esc(m.who || '') + '" placeholder="e.g. employees, investors, regulators"></label>' +
          '<label class="full">Why it matters<input data-mat="' + t[0] + '" data-mf="note" maxlength="300" value="' + esc(m.note || '') + '"></label><label class="full">Our response (policy, action, target)<input data-mat="' + t[0] + '" data-mf="action" maxlength="300" value="' + esc(m.action || '') + '"></label></div>' : '<p class="muted" style="font-size:12.5px;margin:0">Rate the impact or the financial effect to add the details.</p>') + '</div>' : '') + '</div>'; }).join('');
    return subBar([['E', 'Environment (' + rated('E') + ' rated)'], ['S', 'Social (' + rated('S') + ' rated)'], ['G', 'Governance (' + rated('G') + ' rated)']], sub, 'Material topics') +
      '<div class="esg-split"><div><div class="card"><div class="row"><h3 style="margin:0">Material topics</h3><span class="sp"></span><button type="button" class="btn btn-sm btn-gold" id="matFill" title="Champ fills the kind of impact, horizon, stakeholders, why it matters and the response for the rated topics with gaps: you check each before it is saved">✨ Fill the details with Champ</button>' + (sect.length ? '<span class="muted" style="font-size:12.5px">⭐ usually material for ' + esc((V.e.org || {}).industry) + ', listed first</span><button type="button" class="btn btn-sm btn-gold" data-matx-add title="Add a topic that matters to this organisation but is not on the list">＋ Add a topic</button><button type="button" class="btn btn-sm" id="matStart" title="Give the unrated topics usual for this industry a starting rating">Starting ratings</button>' : '<span class="muted" style="font-size:12.5px">Set the industry (Organisation) to see the usual topics</span><button type="button" class="btn btn-sm btn-gold" data-matx-add>＋ Add a topic</button>') + '</div>' +
      '<p class="muted" style="font-size:13px;margin:6px 0 0"><b>Impact</b>: how much the organisation affects people and the planet (GRI 3, ESRS impact materiality). <b>Financial</b>: how much the topic can affect cash flows, cost of capital or value (IFRS S1, ESRS financial materiality). Rating both is double materiality. Press a topic for its references, the kind of impact, horizon, stakeholders and response.</p></div>' +
      '<div class="card esg-list">' + rows + '</div></div><div><div class="card" id="esgLive">' + live('material') + '</div></div></div>';
  }
  // ✨ Champ fills the details of the rated topics (all with a gap, or one): shown for review, only empty fields are filled, nothing saved until taken
  var MF = [['kind', 'Kind'], ['horizon', 'Time horizon'], ['who', 'Raised by'], ['note', 'Why it matters'], ['action', 'Our response']];
  var mfEmpty = function (m, f) { var v = (m || {})[f]; return f === 'kind' ? !(v || []).length : !String(v || '').trim(); };
  function matFillRun(keys) {
    var mat = V.e.mat || {}, ent = V.e, MF0 = {};
    keys = keys || topicsAll().filter(function (t) { var m = mat[t[0]]; return m && (m.imp || m.fin) && MF.some(function (f) { return mfEmpty(m, f[0]); }); }).map(function (t) { return t[0]; }).slice(0, 40);
    if (!keys.length) return toast('Every rated topic has its details. Rate more topics, or open one and use ✨ on it.');
    M.modal('<h2>✨ Material topic details</h2><p class="ask-think" style="margin:8px 0">Champ is filling ' + pl(keys.length, 'topic') + ' from your industry, country and data…</p><div class="actions" style="justify-content:flex-end"><button class="btn" data-close type="button">Cancel</button></div>');
    flush().catch(function () {}).then(function () { bg({ mode: 'esgMatFill', esg: V.id, keys: keys }, function (r) { if (V.e !== ent) return; MF0.ep = r.ep; show(r.topics || {}); }, function (e) { var m = document.getElementById('modal'); if (M.closeModal) M.closeModal(); else if (m && m.close) m.close(); fail(e); }); });
    function show(T) {
      var has = function (x, f) { return f === 'kind' ? (x.kind || []).length > 0 : !!x[f]; },   // a topic is listed only when the AI gives something for a field still empty
        ks = keys.filter(function (k) { var x = T[k], m = mat[k] || {}; return x && MF.some(function (f) { return has(x, f[0]) && mfEmpty(m, f[0]); }); }), name = function (k) { return (topicsAll().filter(function (t) { return t[0] === k; })[0] || [k, k])[1]; };
      if (!ks.length) { M.modal('<h2>✨ Material topic details</h2><p style="margin:8px 0">' + (Object.keys(T).length ? 'Champ found nothing new to add: the fields it suggested are already filled in.' : 'Champ could not get suggestions this time. Try again in a minute, or open one topic and use ✨ on it.') + '</p><div class="actions" style="justify-content:flex-end"><button class="btn" data-close type="button">Close</button></div>'); return; }
      var miss = keys.filter(function (k) { return !T[k]; });
      M.modal('<h2>✨ Material topic details</h2><p class="muted" style="margin:4px 0 10px">Check each suggestion. Only empty fields are filled; what you typed stays. Responses marked “Proposed:” are suggestions, not something in your data.' + (miss.length ? ' <b>' + pl(miss.length, 'topic') + ' came back empty</b>: run ✨ again for ' + (miss.length === 1 ? 'it' : 'them') + '.' : '') + '</p><div style="max-height:58vh;overflow:auto">' +
        ks.map(function (k) { var m = mat[k] || {}, x = T[k];
          return '<div class="card" style="margin:0 0 10px;padding:10px 12px"><label class="cr-chk" style="margin:0 0 6px"><input type="checkbox" data-mfk="' + esc(k) + '" checked> <b>' + esc(name(k)) + '</b></label><table class="tbl esg-tbl"><tbody>' + MF.map(function (f) { var v = f[0] === 'kind' ? (x.kind || []).join(', ') : x[f[0]], keep = !mfEmpty(m, f[0]);
            return v ? '<tr><td style="width:120px"><b>' + f[1] + '</b></td><td>' + (keep ? '<span class="muted">Kept: ' + esc(f[0] === 'kind' ? (m.kind || []).join(', ') : m[f[0]]) + '</span>' : esc(v)) + '</td></tr>' : ''; }).join('') + '</tbody></table></div>'; }).join('') +
        '</div><div class="actions" style="justify-content:flex-end"><button class="btn" data-close type="button">Cancel</button><button class="btn btn-gold" id="mfGo" type="button">Fill the ticked topics</button></div>');
      $('#mfGo').onclick = function () { if (V.e !== ent) return; var n = 0; V.e.mat = V.e.mat || {};
        document.querySelectorAll('[data-mfk]:checked').forEach(function (cb) { var k = cb.getAttribute('data-mfk'), x = T[k], m = V.e.mat[k] = V.e.mat[k] || { imp: 0, fin: 0 }, did = 0;
          MF.forEach(function (f) { if (!mfEmpty(m, f[0])) return; var v = x[f[0]]; if (f[0] === 'kind' ? (v || []).length : v) { m[f[0]] = f[0] === 'kind' ? v.slice() : v; did = 1; } }); n += did; });
        var m0 = document.getElementById('modal'); if (M.closeModal) M.closeModal(); else if (m0 && m0.close) m0.close();
        if (MF0.ep) api('esgLearnFeedback', { ep: MF0.ep, took: n, of: ks.length }).catch(function () {});
        if (!n) return toast('Nothing to fill');
        touch('mat'); body(); toast('✨ Filled the details of ' + pl(n, 'topic') + ': check them in each topic'); };
    }
  }
  // ＋ a topic of the organisation's own: picked from the library (📚, filled in for you) or typed; never a second copy of a topic already there
  var STOPW = { and: 1, the: 1, of: 1, for: 1, with: 1, our: 1, its: 1, in: 1, on: 1, to: 1 };
  var toks = function (t) { return String(t || '').toLowerCase().replace(/&/g, ' and ').split(/[^a-z0-9]+/).filter(function (w) { return w.length > 2 && !STOPW[w]; }).map(function (w) { return w.replace(/(ies)$/, 'y').replace(/s$/, ''); }); };
  function dupOf(name, skipId) {   // the topic already on the page that this name repeats, or null
    var a = toks(name), nm0 = String(name || '').trim().toLowerCase(); if (!nm0) return null; var A = {}; a.forEach(function (w) { A[w] = 1; });
    var all = (SC.topicsFull || []).map(function (t) { return { id: t[0], name: t[1], pillar: t[2] }; }).concat((V.e.matx || []).filter(function (x) { return x.id !== skipId; }).map(function (x) { return { id: x.id, name: x.name, pillar: x.pillar, own: true }; }));
    return all.filter(function (t) { var b = toks(t.name), B = {}, both = 0; b.forEach(function (w) { B[w] = 1; }); Object.keys(B).forEach(function (w) { if (A[w]) both++; }); var u = Object.keys(Object.assign({}, A, B)).length;
      if (String(t.name || '').trim().toLowerCase() === nm0) return true; if (!a.length) return false;   // short or non-English names: the exact name only
      return a.join(' ') === b.join(' ') || (u && both / u >= 0.6) || (both >= 2 && (both === Object.keys(A).length || both === Object.keys(B).length)); })[0] || null;
  }
  function matxEdit(k) {
    var t = k ? (V.e.matx || []).filter(function (y) { return y.id === k; })[0] : null, sub = (V.subs || {}).material || 'E', eid = V.id, PN = { E: 'Environment', S: 'Social', G: 'Governance' };
    if (!t && (V.e.matx || []).length >= 30) return toast('A report can have 30 topics of its own: remove one first.', true);
    var LIB = (SC.topicLib || []).filter(function (x) { return !dupOf(x[0], k); });   // the library, less what is already on the page
    M.modal('<h2>' + (t ? '✎ Edit topic' : '＋ Add a material topic') + '</h2><p class="muted">Pick one from the list (what it covers and the references are filled in for you), or type a topic of your own. Topics already on the page are not offered again.</p>' +
      '<form id="mxF" class="champ-form">' + (t ? '' : '<label>📚 Pick from the list <span class="muted" style="font-weight:400">(' + LIB.length + ' more topics)</span><input id="mxQ" type="search" placeholder="🔎 Search, e.g. haze, migrant workers, plastic" autocomplete="off"></label>' +
        '<select id="mxL" size="6" aria-label="Topics to pick from" style="width:100%;margin:-4px 0 8px">' + ['E', 'S', 'G'].map(function (p) { var G = LIB.filter(function (x) { return x[1] === p; }); return G.length ? '<optgroup label="' + PN[p] + '">' + G.map(function (x) { return '<option value="' + esc(x[0]) + '">' + esc(x[0]) + '</option>'; }).join('') + '</optgroup>' : ''; }).join('') + '</select>' +
        '<p class="muted" style="margin:0 0 6px;font-size:12.5px">…or type your own:</p>') +
      '<label>Topic<input name="tname" required maxlength="100" value="' + esc(t ? t.name : '') + '" placeholder="e.g. Haze and open burning" autocomplete="off"></label><p class="err" id="mxDup" role="alert" style="margin:-4px 0 8px" hidden></p>' +
      '<label>Pillar<select name="pillar">' + ['E', 'S', 'G'].map(function (p) { return '<option value="' + p + '"' + ((t ? t.pillar : sub) === p ? ' selected' : '') + '>' + PN[p] + '</option>'; }).join('') + '</select></label>' +
      '<label>What it covers<textarea name="desc" rows="3" maxlength="300">' + esc(t ? t.desc : '') + '</textarea></label><label>References (optional)<input name="refs" maxlength="120" value="' + esc(t ? t.refs : '') + '" placeholder="e.g. GRI 305 · ESRS E2"></label>' +
      '<div class="actions"><button type="button" class="btn" data-close>Cancel</button><button class="btn btn-gold" type="submit">' + (t ? 'Save' : 'Add the topic') + '</button></div></form>');
    var f = document.getElementById('mxF'), dupBox = document.getElementById('mxDup'), lst = document.getElementById('mxL'), q = document.getElementById('mxQ');
    var check = function () { var d = dupOf(f.tname.value, k); if (!d) { dupBox.hidden = true; return null; }
      dupBox.hidden = false; dupBox.innerHTML = '“' + esc(d.name) + '” is already on the page (' + PN[d.pillar] + (d.own ? ', added by you' : '') + '): rate it there instead. <button type="button" class="btn btn-sm" id="mxGo">Show it</button>';
      document.getElementById('mxGo').onclick = function () { M.closeModal(); V.subs = V.subs || {}; V.subs.material = d.pillar; V.open.mat = d.id; body(); }; return d; };
    f.tname.oninput = check;
    if (lst) { lst.onchange = function () { var x = LIB.filter(function (y) { return y[0] === lst.value; })[0]; if (!x) return; f.tname.value = x[0]; f.pillar.value = x[1]; f.desc.value = x[2]; f.refs.value = x[3]; check(); };
      q.oninput = function () { var w = q.value.trim().toLowerCase(); [].forEach.call(lst.querySelectorAll('option'), function (o) { var x = LIB.filter(function (y) { return y[0] === o.value; })[0]; o.hidden = !!w && (x[0] + ' ' + x[2] + ' ' + x[3]).toLowerCase().indexOf(w) < 0; }); };
      q.onkeydown = function (e) { if (e.key === 'ArrowDown') { e.preventDefault(); lst.focus(); } }; }
    setTimeout(function () { (q || f.tname).focus(); }, 30);
    f.onsubmit = function (ev) { ev.preventDefault(); var o = { name: f.tname.value.trim(), pillar: f.pillar.value, desc: f.desc.value.trim(), refs: f.refs.value.trim() }; if (!o.name) return; if (check()) return;
      if (V.id !== eid) { M.closeModal(); return; } V.e.matx = V.e.matx || []; var t2 = k ? V.e.matx.filter(function (y) { return y.id === k; })[0] : null;   // the saved list may have been replaced while the form was open
      if (k && !t2) { M.closeModal(); return toast('That topic was removed meanwhile.', true); } if (t2) Object.assign(t2, o); else { o.id = 'x' + rid().slice(0, 10).toUpperCase(); V.e.matx.push(o); V.open.mat = o.id; }
      V.subs = V.subs || {}; V.subs.material = o.pillar; M.closeModal(); touch('matx'); body(); toast(t ? 'Topic saved' : 'Topic added: rate its impact and financial effect'); };
  }
  function live(t) { if (t === 'material') return '<h3>Double materiality matrix</h3>' + matrix(true) + MX_WHY; if (t === 'avoid') return avoidSummary(); if (t === 'achieve') return progSummary(); if (t === 'credits') return creditsSummary(); if (t === 'pricing') return pricingSummary() + (((V.subs || {}).pricing || 'cbam') === 'cbam' ? CBAM_DATES : ''); return ''; }
  var CBAM_DATES = '<div class="esg-gaps esg-rule"><b>Key dates</b><ul><li><b>EU</b>: definitive regime from 1 Jan 2026; importers over 50 t a year need authorisation; certificate sales open 1 Feb 2027; first declaration and surrender for 2026 imports by 30 Sep 2027.</li><li>Default values carry a mark-up (10% in 2026, rising); verified actual data from the producer usually costs less.</li><li><b>UK</b>: starts 1 Jan 2027; return and payment for 2027 due 31 May 2028, then quarterly.</li></ul>';

  /* ---------- 🌱 carbon avoidance ---------- */
  function avoidSummary() {
    var a = V.calc.avoid, cats = Object.keys(a.byCat);
    return '<h3>Avoided emissions</h3><div class="esg-big"><b>' + nf(a.total) + '</b><span>tCO2e avoided in the year</span></div>' + meter([['Delivered', Math.round(a.delivered), Math.max(1, Math.round(a.total))], ['Third-party verified', Math.round(a.verified), Math.max(1, Math.round(a.total))]]) +
      (cats.length ? '<h4 style="margin:12px 0 6px">By kind of solution</h4>' + bars(cats.map(function (k) { return [k, a.byCat[k]]; }), 't') : '') +
      '<div class="esg-gaps esg-rule"><b>How it is reported</b><ul><li>Avoided emissions sit <b>beside</b> the Scope 1, 2 and 3 inventory and are never subtracted from it (WBCSD Guidance on Avoided Emissions, GHG Protocol).</li><li>Each result = quantity × (baseline factor − solution factor) × the share attributed to you.</li><li>Your footprint this year: <b>' + tco(V.calc.em.total) + '</b>.</li></ul></div>';
  }
  // a compact list: one line per item, and only the item being edited opens (so a long register never runs on for screens)
  V.open = V.open || {};
  function rowList(key, L, head, line, editor, empty) {
    if (!L.length) return '<div class="card empty" style="padding:24px">' + empty + '</div>';
    return '<div class="card esg-list"><div class="esg-lh">' + head + '</div>' + L.map(function (x, i) { var on = V.open[key] === x.id || (!V.open[key] && false);
      return '<div class="esg-li' + (on ? ' on' : '') + '" data-li="' + key + '" data-i="' + i + '"><button type="button" class="esg-lr" data-open="' + key + '" data-id="' + esc(x.id || '') + '" aria-expanded="' + on + '">' + line(x, i) + '<i class="esg-chev" aria-hidden="true">›</i></button>' +
        (on ? '<div class="esg-ed">' + editor(x, i) + '</div>' : '') + '</div>'; }).join('') + '</div>';
  }
  var opts = function (A, v) { return A.map(function (x) { return '<option' + (x === v ? ' selected' : '') + '>' + esc(x) + '</option>'; }).join(''); };
  var inp = function (attr, k, v, extra) { return '<input ' + attr + '="' + k + '" value="' + esc(v == null ? '' : v) + '"' + (extra || '') + '>'; };
  var numIn = function (attr, k, v, unit) { return '<span class="esg-in"><input type="number" step="any" ' + attr + '="' + k + '" value="' + esc(v == null ? '' : v) + '">' + (unit ? '<i>' + esc(unit) + '</i>' : '') + '</span>'; };
  /* ---------- 🏁 achievements and progress against the previous year: "we did", visible in every pillar of both documents ---------- */
  var POLX = {};   // report id → the policies in place (esgPolicyStatus), for the report's and the statement's policy chapter
  var PROG = {};   // report id → { progress, kpis } from the server (the previous full year comes from the organisation's earlier report or the vault)
  function loadProg(id) { return api('esgProgress', { id: id }).then(function (d) { PROG[id] = d; return d; }, function () { PROG[id] = { progress: null, kpis: [], failed: true }; return PROG[id]; }); }   // a failed lookup is never read as 'no earlier year'
  var PILN = { C: 'Climate and emissions', E: 'Environment', S: 'Social', G: 'Governance' };
  function chg(x) { if (x.change == null) return 'New'; if (Math.abs(x.change) < 0.05) return 'No change'; return (x.change > 0 ? 'Up ' : 'Down ') + nf(Math.abs(x.change), 1) + (x.kind === 'points' ? ' pts' : '%'); }
  function progSummary() {
    var P = (PROG[V.e.id] || {}).progress;
    if (!PROG[V.e.id]) return '<h3>Progress against last year</h3><p class="muted">Working it out…</p>';
    if (PROG[V.e.id].failed) return '<h3>Progress against last year</h3><p class="muted" style="font-size:13px">The comparison could not be loaded just now.</p><button class="btn btn-sm" type="button" id="progRetry">↻ Try again</button>';
    if (!P) return '<h3>Progress against last year</h3><p class="muted" style="font-size:13px">Name the organisation and the reporting year (Organisation tab) and save, so this year can be matched with the previous one.</p>';
    if (!P.prev && !P.items.length) return '<h3>Progress against last year</h3><p class="muted" style="font-size:13px">' + esc(P.note || 'No previous year yet.') + '</p>';
    var by = function (k) { return P.items.filter(function (x) { return x.pillar === k; }); };
    return '<h3>Progress: ' + esc(P.now) + ' against ' + esc(P.prev || 'last year') + '</h3>' + (P.prev ? '' : '<p class="muted" style="font-size:12.5px">' + esc(P.note || '') + '</p>') + '<div class="esg-big"><b>' + P.improved + '</b><span>measures improved · ' + P.worse + ' got worse' + (P.indexYoy != null ? ' · ESG Progress Index ' + (P.indexYoy >= 0 ? '+' : '') + P.indexYoy + '%' : '') + '</span></div>' +
      Object.keys(PILN).filter(function (k) { return by(k).length; }).map(function (k) { return '<h4 style="margin:12px 0 4px">' + PILN[k] + '</h4><table class="tbl esg-prog"><tbody>' + by(k).map(function (x) {
        return '<tr><td>' + esc(x.label) + '</td><td class="r muted">' + nf(x.prev, 2) + ' → <b>' + nf(x.now, 2) + '</b> <small>' + esc(x.unit || '') + '</small></td><td class="r"><span class="pill t-' + (x.better === 'better' ? 'green' : x.better === 'worse' ? 'red' : '') + '">' + esc(chg(x)) + '</span></td></tr>'; }).join('') + '</tbody></table>'; }).join('') +
      '<p class="muted" style="font-size:12px;margin:10px 0 0">These lead each pillar in the statement and the report, beside your achievements, so readers see what was done before what is planned.</p>';
  }
  // 🖼 achievement photos: fetched once, kept for the session
  var IMGC = {}, IMGP = {};
  function imgLoad(id, k) { if (IMGC[k]) return Promise.resolve(IMGC[k]); return IMGP[k] || (IMGP[k] = api('esgImgGet', { id: id, img: k }).then(function (r0) { IMGC[k] = r0.url; return r0.url; }, function () { delete IMGP[k]; return null; })); }
  function achAiShow(aid, r0) {   // ✨ what the AI wrote, to take or leave
    M.modal('<h2>✨ The AI\'s draft</h2><p class="muted" style="margin:-4px 0 10px">Check the figures before you use it. Nothing is saved until you press Use it.</p><form id="aaF" class="champ-form"><label>Result<input name="result" maxlength="400" value="' + esc(r0.result || '') + '"></label><label>The story for the report<textarea name="story" rows="7" maxlength="1500">' + esc(r0.story || '') + '</textarea></label>' +
      (r0.measure && r0.measure.metric ? '<label class="row" style="gap:8px;font-weight:400"><input type="checkbox" name="meas" checked> Also set the measure: ' + esc(r0.measure.metric) + (r0.measure.unit ? ' (' + esc(r0.measure.unit) + ')' : '') + ', better when ' + esc(r0.measure.better) + '</label>' : '') +
      '<div class="actions"><button type="button" class="btn" data-close>Cancel</button><button class="btn btn-gold" type="submit">Use it</button></div></form>');
    var f = document.getElementById('aaF'); f.onsubmit = function (ev) { ev.preventDefault(); var a = (V.e.achieve || []).filter(function (y) { return y.id === aid; })[0]; if (!a) { M.closeModal(); return toast('That achievement is not there any more.', true); }
      a.result = f.result.value.trim(); a.story = f.story.value.trim(); if (f.meas && f.meas.checked && !a.metric) { a.metric = r0.measure.metric; a.unit = a.unit || r0.measure.unit; a.better = r0.measure.better; }
      M.closeModal(); touch('achieve'); if (V.tab === 'achieve') { var y = scrollY; body(); scrollTo(0, y); } toast('Result and story added: check them, then they go into the report'); };
  }
  function achieveTab() {
    var L = V.e.achieve || [], K = (PROG[V.e.id] || {}).kpis || [];
    var head = '<span>What we did</span><span>Pillar · area</span><span>Status</span><span class="r">Result</span><span></span>';
    var line = function (x) { var m = x.metric && x.prev !== '' && x.prev != null && x.now !== '' && x.now != null ? nf(+x.prev, 2) + ' → ' + nf(+x.now, 2) + ' ' + (x.unit || '') : ''; return '<span class="n">' + esc(x.what || 'Untitled') + '</span><span class="muted">' + esc(PILN[x.pillar] || '') + (x.area ? '<small>' + esc(x.area) + '</small>' : '') + '</span><span><span class="pill' + (x.status === 'Done' ? ' t-green' : '') + '">' + esc(x.status || 'Done') + '</span></span><span class="r">' + esc(m) + '</span>'; };
    var ed = function (x, i) { var areas = (SC.achAreas || {})[x.pillar || 'C'] || [];
      return '<div class="esg-form esg-form-4" data-ahi="' + i + '"><label class="full">What we did' + inp('data-ah', 'what', x.what, ' maxlength="160" placeholder="e.g. Took delivery of four new-generation aircraft"') + '</label>' +
        '<label>Pillar<select data-ahp="' + i + '">' + Object.keys(PILN).map(function (k) { return '<option value="' + k + '"' + ((x.pillar || 'C') === k ? ' selected' : '') + '>' + PILN[k] + '</option>'; }).join('') + '</select></label>' +
        '<label>Area<select data-ah="area"><option value="">–</option>' + opts(areas, x.area) + '</select></label><label>Status<select data-ah="status">' + opts(SC.achStatus || ['Done', 'Under way'], x.status || 'Done') + '</select></label><label>When' + inp('data-ah', 'when', x.when, ' maxlength="30" placeholder="e.g. March 2026"') + '</label>' +
        '<label class="full">Result' + inp('data-ah', 'result', x.result, ' maxlength="400" placeholder="What changed because of it, in a sentence, with a figure if you have one"') + '</label>' +
        '<label>Measure (optional)' + inp('data-ah', 'metric', x.metric, ' maxlength="100" placeholder="e.g. Fuel efficiency"') + '</label><label>Last year' + numIn('data-ah', 'prev', x.prev, x.unit || '') + '</label><label>This year' + numIn('data-ah', 'now', x.now, x.unit || '') + '</label>' +
        '<label>Unit' + inp('data-ah', 'unit', x.unit, ' maxlength="40" placeholder="L per 100 RTK, %, t…"') + '</label><label>Better when<select data-ah="better">' + opts(['lower', 'higher'], x.better || 'lower') + '</select></label>' +
        '<label class="full">The story for the report <span class="muted" style="font-weight:400">(optional: what was done, why it mattered, the result, what comes next)</span><textarea data-ah="story" rows="4" maxlength="1500" placeholder="A short paragraph the ESG report tells about this achievement">' + esc(x.story || '') + '</textarea></label>' +
        '<div class="full ah-ph"><b>Photos</b> <span class="muted">' + (x.photos || []).length + ' of 3 · shown with this achievement in the ESG report</span><div class="ah-phr">' + (x.photos || []).map(function (p, j) { return '<figure class="ah-phf"><img data-imgid="' + esc(p.id) + '" alt="' + esc(p.cap || x.what || 'Achievement photo') + '"' + (IMGC[p.id] ? ' src="' + IMGC[p.id] + '"' : '') + '><input data-ahcap="' + i + ':' + j + '" value="' + esc(p.cap || '') + '" maxlength="120" placeholder="Caption" aria-label="Caption for photo ' + (j + 1) + '"><button type="button" class="esg-phx" data-ahphx="' + i + ':' + j + '" aria-label="Remove photo ' + (j + 1) + '">✕</button></figure>'; }).join('') +
          ((x.photos || []).length < 3 ? '<button class="btn btn-sm" type="button" data-ahphadd="' + i + '">＋ Add photos</button><input type="file" data-ahphin="' + i + '" accept="image/*" multiple hidden>' : '') + '</div></div></div>' +
        '<div class="row" style="justify-content:flex-end;margin-top:8px;gap:6px"><button class="btn btn-sm btn-ai" type="button" data-ahai="' + i + '" title="The AI drafts the result and the story from what you entered and the report\'s figures">✨ Help me write it</button><button class="btn btn-sm" type="button" data-ahdel="' + i + '">🗑 Remove</button></div>'; };
    return '<div class="esg-split"><div><div class="card"><div class="row"><h3 style="margin:0">Achievements this year</h3><span class="sp"></span>' +
      (K.length ? '<select id="ahKpi" aria-label="Add a measure your sector usually reports"><option value="">＋ A measure for your sector…</option>' + K.map(function (k, j) { return '<option value="' + j + '">' + esc(k[0] + ' (' + k[1] + ')') + '</option>'; }).join('') + '</select>' : '') +
      '<button class="btn btn-sm btn-gold" type="button" id="ahAdd">＋ Add an achievement</button></div>' +
      '<p class="muted" style="font-size:13px;margin:8px 0 0">What the organisation did this year in each pillar, with its result: new fleet or equipment, fuel and energy savings, sustainable fuel, route and network changes, safety, training, diversity, partnerships, technology, certifications and compliance. Each one appears in its pillar in the statement and the report, ahead of the plans. Only what you record here is claimed.</p></div>' +
      rowList('achieve', L, head, line, ed, 'No achievements recorded yet. Add what was delivered this year, or pick a measure your sector usually reports.') + '</div><div><div class="card" id="esgLive">' + progSummary() + '</div></div></div>';
  }
  // the highlights that open a pillar in the documents: the measures that moved, then what was done (blocks for the document studio)
  function highlights(pils, small, lim) {
    var P = (PROG[V.e.id] || {}).progress, A = (V.e.achieve || []).filter(function (x) { return pils.indexOf(x.pillar) >= 0 && x.what; }), out = [];
    var M0 = P ? P.items.filter(function (x) { return pils.indexOf(x.pillar) >= 0 && x.better !== 'same'; }).sort(function (a, b) { return (a.better === 'better' ? 0 : 1) - (b.better === 'better' ? 0 : 1) || Math.abs(b.change || 0) - Math.abs(a.change || 0); }) : [];
    if (!M0.length && !A.length) return out;
    out.push({ t: 'h', text: 'Highlights this year' });
    if (M0.length) out.push({ t: 'stats', items: M0.slice(0, lim ? 2 : small ? 3 : 4).map(function (x) { return { v: chg(x), l: (x.short || x.label) + (x.better === 'worse' ? ' (worse)' : '') + ' vs ' + (P.prev || 'last year') }; }) });
    if (A.length) out.push({ t: 'cards', cols: Math.min(small ? 2 : 3, A.slice(0, lim ? 2 : small ? 4 : 6).length), items: A.slice(0, lim ? 2 : small ? 4 : 6).map(function (x) { var m = x.metric && x.prev != null && x.prev !== '' && x.now != null && x.now !== '' ? x.metric + ': ' + nf(+x.prev, 2) + ' to ' + nf(+x.now, 2) + (x.unit ? ' ' + x.unit : '') : ''; return { title: x.what, text: [(x.status === 'Done' ? 'Delivered' + (x.when ? ' ' + x.when : '') : 'Under way') + (x.area ? ' · ' + x.area : '') + '.', x.result, m].filter(Boolean).join(' ') }; }) });
    // 🖼 the photos you added to an achievement go with it in its own chapter (each set once in the document)
    if (A.length) A.slice(0, lim ? 2 : small ? 4 : 6).filter(function (x) { return ACHCOL[x.id] && !ACHSEEN[x.id]; }).slice(0, lim ? 1 : 3).forEach(function (x) { ACHSEEN[x.id] = 1; out.push(ACHCOL[x.id]); });
    return out;
  }
  var D_LIM = 0, ACHSEEN = {};
  function yearReview(kind) {
    var P = (PROG[V.e.id] || {}).progress, S = ((V.docs[kind] || {}).sections) || {}, nl = false, small = kind !== 'report', A = (V.e.achieve || []).filter(function (x) { return x.what; });
    var B = [S.year_in_review ? { t: 'p', text: S.year_in_review, noTr: (((V.docs[kind] || {}).lang) || 'en') === DL } : null];   // already in the document's language only when the narrative was written in it
    if (PROG[V.e.id] && PROG[V.e.id].failed) B.push({ t: 'callout', title: 'Comparison not available', text: 'The comparison with the previous year could not be loaded when this document was made. Make the document again to include it.' });
    else if (P && (P.prev || P.items.length)) {
      var pv = P.prev || 'Last year';
      B.push({ t: 'stats', items: [{ v: String(P.items.filter(function (x) { return x.better === 'better'; }).length), l: 'measures improved on ' + pv }, { v: String(P.items.filter(function (x) { return x.better === 'worse'; }).length), l: 'measures got worse' }, { v: String(A.filter(function (x) { return x.status === 'Done'; }).length), l: 'initiatives delivered' }].concat(P.indexYoy != null ? [{ v: (P.indexYoy >= 0 ? '+' : '') + nf(P.indexYoy, 1) + '%', l: 'GKH ESG Progress Index' + (P.target ? ' · ' + P.target + ' for the target' : '') }] : []) });
      B.push({ t: 'table', title: P.now + ' against ' + pv, head: ['Pillar', 'Measure', pv, P.now, 'Change'], rows: P.items.slice(0, small ? (D_LIM ? 6 : 10) : 24).map(function (x) { return [PILN[x.pillar] || '', { t: x.label, b: true }, { t: nf(x.prev, 2) + (x.unit ? ' ' + x.unit : ''), right: true }, { t: nf(x.now, 2) + (x.unit ? ' ' + x.unit : ''), right: true }, { t: chg(x), right: true, rag: x.better === 'better' ? 'G' : x.better === 'worse' ? 'R' : 'A' }]; }) });
    }
    if (!small) { var AD = A.filter(function (x) { return x.story || ACHCOL[x.id]; }).slice(0, 10);   // 🏁 the achievements in detail: their photos and stories (the full report)
      AD = AD.filter(function (x) { return x.story || !ACHSEEN[x.id]; }); if (AD.length) { B.push({ t: 'h', text: 'Our achievements in detail' }); AD.forEach(function (x) { if (ACHCOL[x.id] && !ACHSEEN[x.id]) { ACHSEEN[x.id] = 1; B.push(ACHCOL[x.id]); } else B.push({ t: 'h', text: x.what }); if (x.story) B.push({ t: 'p', text: x.story, noTr: false }); }); } }   // photos already shown in a chapter are not repeated
    if (!(P && (P.prev || P.items.length)) && !(PROG[V.e.id] && PROG[V.e.id].failed)) B.push({ t: 'callout', title: 'The first year measured', text: 'There is no earlier year to compare with yet, so this year is the baseline that next year\'s progress will be measured against.' });
    return B.filter(Boolean);
  }
  // 🏢 the logo for the back cover (kept on the server like the achievement photos); without one, a wordmark is drawn from the name
  function brandCard() { var lg = (V.e.brand || {}).logo;
    if (lg && !IMGC[lg]) imgLoad(V.e.id, lg).then(function (u) { var im = document.getElementById('brLogo'); if (u && im) im.src = u; });
    return '<div class="card" style="margin-top:14px"><div class="row"><h3 style="margin:0">Logo</h3><span class="sp"></span>' + (lg ? '<button class="btn btn-sm" type="button" id="brDel">🗑 Remove</button>' : '') + '<label class="btn btn-sm btn-gold" for="brIn">' + (lg ? 'Replace' : '＋ Upload the logo') + '</label><input type="file" id="brIn" accept="image/*" hidden></div>' +
      '<p class="muted" style="font-size:13px;margin:6px 0 0">Shown on the back cover of the statement and the report. A PNG with a transparent background looks best. Without one, the back cover shows the name as a designed wordmark (with the tagline above, if there is one).</p>' +
      (lg ? '<div class="br-logo"><img id="brLogo" alt="Logo"' + (IMGC[lg] ? ' src="' + IMGC[lg] + '"' : '') + '></div>' : '') + '</div>';
  }
  function logoShrink(f) { return new Promise(function (ok) { var r0 = new FileReader(); r0.onload = function () { var im = new Image(); im.onload = function () { var k = Math.min(1, 1000 / Math.max(im.width, im.height)), c = document.createElement('canvas'); c.width = Math.max(1, Math.round(im.width * k)); c.height = Math.max(1, Math.round(im.height * k)); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); ok(c.toDataURL('image/png')); }; im.onerror = function () { ok(null); }; im.src = r0.result; }; r0.onerror = function () { ok(null); }; r0.readAsDataURL(f); }); }
  // ✍ the message signed off: the contact's name in a script hand, their title, and who issues the report (the CEO, or the CSO when that is
  //    the contact's role), drawn once as a picture so every format shows it the same. Nothing when no contact name is filled in.
  var SIGN = {}, SIGF = null;
  // the message's own closing lines (the name, title, organisation, a date), which the sign-off replaces
  // a table the AI wrote in Markdown (| a | b | lines) is set as a real table between the paragraphs around it
  function mdTables(v, noTr) { var L = String(v).split('\n'), out = [], buf = [], i = 0, row = function (l) { return l.trim().replace(/^\|/, '').replace(/\|$/, '').split('|').map(function (c) { return c.trim().replace(/\*\*/g, ''); }); };
    var flush = function () { var t = buf.join('\n').trim(); if (t) out.push({ t: 'p', text: t, noTr: noTr }); buf = []; };
    while (i < L.length) { var l = L[i]; if (/^\s*\|.*\|\s*$/.test(l) && i + 1 < L.length && /^\s*\|?\s*:?-{2,}/.test(L[i + 1])) { flush(); var head = row(l), rows = []; i += 2; while (i < L.length && /^\s*\|.*\|\s*$/.test(L[i])) { var r = row(L[i]); if (r.length) { r[0] = { t: r[0], b: true }; rows.push(r); } i++; }
        var tb = { t: 'table', head: head, rows: rows, noTr: noTr }; if (head.length === 2) tb.widths = [2.4, 3.6]; out.push(tb); continue; } buf.push(l); i++; }
    flush(); return out.length === 1 ? out[0] : out; }
  function noSign(t) { var o = ((V.e || {}).org) || {}, k = [o.contact, o.contactRole, o.name].filter(Boolean).map(function (x) { return String(x).trim().toLowerCase(); }); if (!t || !k.length) return t;
    var L = String(t).replace(/\s+$/, '').split(/\n/), n = 0; while (L.length && n < 6) { var x = L[L.length - 1].trim().replace(/[.,]$/, '').toLowerCase(); if (!x || k.indexOf(x) >= 0 || /^(chief|managing|group|executive|ceo|cso|chair)/i.test(x) && x.length < 60 || /^\d{1,2}\s+\w+\s+\d{4}$|^\w+\s+\d{1,2},?\s+\d{4}$|^\d{4}-\d{2}-\d{2}$/.test(x)) { L.pop(); n++; } else break; } return L.join('\n'); }
  function signPrep(snap) {
    var o = snap.org || {}, nm = String(o.contact || '').trim(), role = String(o.contactRole || '').trim(), id = snap.id; delete SIGN[id]; if (!nm) return Promise.resolve();
    var issuer = /sustainab/i.test(role) ? 'Chief Sustainability Officer' : /chief executive|\bceo\b|managing director|president/i.test(role) ? 'Chief Executive Officer' : '';
    // the sign-off: the name in an old-style copperplate script (a picture, so every format shows the same hand), sized just above the
    // body text, then the title and organisation in the report's own small type
    SIGF = SIGF || (window.FontFace ? new FontFace('Pinyon Script', 'url(/assets/pinyon-script.woff2)').load().then(function (f) { document.fonts.add(f); return true; }).catch(function () { return false; }) : Promise.resolve(false));
    return SIGF.then(function () { var cv = document.createElement('canvas'), g = cv.getContext('2d'), F = '120px "Pinyon Script", "Edwardian Script ITC", "Snell Roundhand", "Segoe Script", cursive';
      g.font = F; var tw = Math.ceil(g.measureText(nm).width), W = tw + 40, H = 170; cv.width = W; cv.height = H; g.font = F; g.fillStyle = '#1b2a4a'; g.textBaseline = 'alphabetic'; g.fillText(nm, 14, 118);
      SIGN[id] = { t: 'signoff', name: nm, role: role, org: o.name || '', issuer: issuer, img: { url: cv.toDataURL('image/png'), w: W, h: H } }; });
  }
  // ⚖ the closing pages of both documents: the disclaimer (the client and Global Knowledge House) and the back cover, made before the document
  var CLOSE = {}, GKHG = null;
  function closingPrep(snap) {
    var o = snap.org || {}, name = o.name || 'The organisation', id = snap.id, e = snap.e || {}, lg = (e.brand || {}).logo, T0 = ((M.studio && M.studio.themes && M.studio.themes()) || []).filter(function (t) { return t.id === THEME; })[0] || { ink: '#0C3A2C', accent: '#4CA860', light: '#A8DC7C', paper: '#F0F7F1' };
    var own = name;
    var dis = { title: 'Disclaimer', paras: ['All rights reserved. This document or any part thereof may not, without the written consent of ' + own + ', be copied, reprinted or reproduced in any material form including, but not limited to, photocopying, transcribing, transmitting or storing it in any medium, or translating it into any language, in any form or by any means, whether electronic, mechanical, xerographic, optical, magnetic or otherwise.',
        'This report is published for shareholders, investors, regulators, customers, employees and other stakeholders. Unless otherwise indicated, all copyright, trade marks and other intellectual property rights in it belong to ' + own + '. It may be quoted with acknowledgement of the source.',
        'This document contains forward-looking statements and estimates based on information available when it was prepared. Figures marked as estimates or indicative defaults may change as better data becomes available. Nothing in it is financial, legal or investment advice.'],
      thanks: 'We thank you for your continued support in our efforts to contribute to the ESG and SDG initiatives.',
      contact: { org: name, left: String(o.address || '').split(/\n|,\s*(?=\S)/).map(function (x) { return x.trim(); }).filter(Boolean).slice(0, 4), right: [webFix(o.website), o.phone ? 'Tel ' + o.phone : '', [o.contact, o.contactRole].filter(Boolean).join(', '), webFix(o.contactEmail), o.contactPhone && o.contactPhone !== o.phone ? 'Direct ' + o.contactPhone : ''].filter(Boolean) }, ink: T0.ink, accent: T0.accent, light: T0.light, paper: T0.paper };
    var loadImg = function (u) { return u ? new Promise(function (ok) { var im = new Image(); im.onload = function () { ok(im); }; im.onerror = function () { ok(null); }; im.src = u; }) : Promise.resolve(null); };
    var PS = photoSet(id), circ = [].concat(PS.gen.slice(1, 3), PS.E.slice(0, 1), PS.S.slice(0, 1), PS.G.slice(0, 1), PS.gen.slice(3)).slice(0, 5).map(function (p) { return p.u; }), back = (PS.back || [])[0];
    GKHG = GKHG || loadImg('/assets/gkh-globe.webp');
    return Promise.all([lg ? imgLoad(id, lg).then(loadImg) : Promise.resolve(null), loadImg(back && back.u), GKHG].concat(circ.map(loadImg))).then(function (L) {
      var logo = L[0], bg = L[1], globe = L[2], C0 = L.slice(3).filter(Boolean), W = 1240, H = 1754, cv = document.createElement('canvas'); cv.width = W; cv.height = H; var g = cv.getContext('2d');
      var gr = g.createLinearGradient(0, 0, W, H); gr.addColorStop(0, T0.ink); gr.addColorStop(1, T0.accent); g.fillStyle = gr; g.fillRect(0, 0, W, H);
      if (bg) { var k = Math.max(W / bg.width, H / bg.height), sw = W / k, sh = H / k; g.drawImage(bg, (bg.width - sw) / 2, (bg.height - sh) / 2, sw, sh, 0, 0, W, H);   // the photo as it is: no tint; only a soft shade at the very bottom so the credit line reads
        var ov = g.createLinearGradient(0, H - 260, 0, H); ov.addColorStop(0, 'rgba(0,0,0,0)'); ov.addColorStop(1, 'rgba(0,0,0,.55)'); g.fillStyle = ov; g.fillRect(0, H - 260, W, 260); }
      g.save(); g.globalAlpha = bg ? 0 : 0.13; g.fillStyle = '#fff'; [[620, 140, 260], [860, 330, 200], [90, 960, 260], [980, 1460, 180], [1100, 1600, 140]].forEach(function (q, i) { g.beginPath(); g.moveTo(q[0], q[1]); g.lineTo(q[0] + q[2], q[1]); g.lineTo(q[0] + q[2] - q[2] * 0.45, q[1] + q[2] * 0.55); g.lineTo(q[0] - q[2] * 0.45, q[1] + q[2] * 0.55); g.closePath(); if (i % 2) { g.lineWidth = 6; g.strokeStyle = '#fff'; g.stroke(); } else g.fill(); }); g.restore();   // light parallelograms, as in the sample
      // the logo, or a wordmark of the name
      if (logo) { var lk = Math.min(440 / logo.width, 150 / logo.height), lw = logo.width * lk, lh = logo.height * lk, lx = W - 90 - lw, ly = 90;   // top right, on the photo: dark lettering turned white (colours kept) with a soft shadow, no box
        var lc = document.createElement('canvas'); lc.width = Math.round(lw); lc.height = Math.round(lh); var lg2 = lc.getContext('2d'); lg2.drawImage(logo, 0, 0, lc.width, lc.height);
        try { var LQ = lg2.getImageData(0, 0, lc.width, lc.height), ld = LQ.data; for (var q = 0; q < ld.length; q += 4) { if (ld[q + 3] < 10) continue; var mx = Math.max(ld[q], ld[q + 1], ld[q + 2]) / 255, mn = Math.min(ld[q], ld[q + 1], ld[q + 2]) / 255; if ((mx + mn) / 2 < 0.3) { ld[q] = ld[q + 1] = ld[q + 2] = 255; } } lg2.putImageData(LQ, 0, 0); } catch (x) {}
        g.save(); g.shadowColor = 'rgba(0,0,0,.55)'; g.shadowBlur = 22; g.shadowOffsetY = 3; g.drawImage(lc, lx, ly, lw, lh); g.restore(); }
      else { g.fillStyle = '#fff'; g.textAlign = 'center'; var fs = 96, nm = name.toUpperCase(); g.font = 'italic 800 ' + fs + 'px Poppins, Arial, sans-serif'; while (g.measureText(nm).width > 980 && fs > 40) { fs -= 4; g.font = 'italic 800 ' + fs + 'px Poppins, Arial, sans-serif'; } g.fillText(nm, W / 2, 660); g.fillStyle = T0.light; g.fillRect(W / 2 - Math.min(490, g.measureText(nm).width / 2), 684, Math.min(980, g.measureText(nm).width), 6);
        if (o.tagline) { g.fillStyle = '#fff'; g.font = '500 34px Poppins, Arial, sans-serif'; g.fillText(String(o.tagline).toUpperCase().split('').join(String.fromCharCode(8202)), W / 2, 744); } }
      // round photos from the report
      var spots = [[230, 1250, 150], [450, 1350, 140], [700, 1270, 140], [960, 1180, 150], [880, 1420, 140]];
      C0.forEach(function (im, i) { var q = spots[i], k = Math.max(2 * q[2] / im.width, 2 * q[2] / im.height), sw = 2 * q[2] / k, sh = 2 * q[2] / k; g.save(); g.beginPath(); g.arc(q[0], q[1], q[2], 0, Math.PI * 2); g.closePath(); g.shadowColor = 'rgba(0,0,0,.35)'; g.shadowBlur = 24; g.fillStyle = '#fff'; g.fill(); g.clip(); g.drawImage(im, (im.width - sw) / 2, (im.height - sh) / 2, sw, sh, q[0] - q[2], q[1] - q[2], 2 * q[2], 2 * q[2]); g.restore(); });
      // designed and developed by Global Knowledge House
      if (globe) g.drawImage(globe, 60, 1610, 70, 70 * globe.height / globe.width);
      g.fillStyle = '#fff'; g.textAlign = 'left'; g.font = '700 24px Poppins, Arial, sans-serif'; ['DESIGNED & DEVELOPED BY', 'GLOBAL KNOWLEDGE HOUSE'].forEach(function (t, i) { g.fillText(t, 146, 1640 + i * 32); });
      CLOSE[id] = { disclaimer: dis, back: { url: cv.toDataURL('image/jpeg', 0.9), w: W, h: H } };
      return signPrep(snap);
    }).catch(function () { CLOSE[id] = { disclaimer: dis, back: null }; });
  }
  // the conclusion when the narrative was written before it had one: put together from the figures
  // 🏁 the Conclusion and its Looking Ahead, when the AI narrative has none (or was written before they existed): drawn from the report's own figures, in a forward-looking voice
  function conclusionOf(X, S) {
    var c = X.c, o = X.o, e = X.e || {}, em = X.em || {}, nm = o.name || 'The organisation', yr = o.year ? ' in ' + o.year : ' this year';
    var P = [['environment', c.env.score], ['social', c.soc.score], ['governance', c.gov.score]].sort(function (a, z) { return z[1] - a[1]; });
    var A = (e.achieve || []).filter(function (x) { return x && x.what; }), done = A.filter(function (x) { return /done|achieved|complete/i.test(x.status || ''); });
    var tops = (X.mat || []).slice(0, 3).map(function (m) { return m.tp[1]; }).filter(Boolean);
    var gaps = (c.env.why || []).concat(c.soc.why || [], c.gov.why || []).filter(Boolean);
    var lc = function (t) { t = String(t || '').trim().replace(/\.$/, ''); return t ? t.charAt(0).toLowerCase() + t.slice(1) : ''; };
    var intensity = o.revenue && em.total ? nf(em.total / o.revenue, 1) + ' tCO2e per million of revenue' : '';
    var conc = [
      nm + ' reports its sustainability performance' + yr + ((X.std || []).length ? ' under ' + X.std.slice(0, 4).join(', ') : '') + '.',
      em.total ? 'Total measured emissions were ' + nf(em.total) + ' tCO2e' + (em.s1t != null ? ': Scope 1 ' + nf(em.s1t) + ', Scope 2 ' + nf(em.s2loc) + (em.s3t ? ' and Scope 3 ' + nf(em.s3t) : '') : '') + (intensity ? ', an intensity of ' + intensity : '') + '. Measuring this footprint carefully, source by source, gives a clear baseline to set targets against and to track every year.' : '',
      A.length ? 'This year brought ' + A.length + ' achievement' + (A.length > 1 ? 's' : '') + (done.length ? ', ' + done.length + ' already delivered' : '') + ', including ' + A.slice(0, 3).map(function (x) { return lc(x.what); }).join(', ').replace(/, ([^,]*)$/, ' and $1') + '. Each one shows sustainability moving from commitment into everyday operations.' : '',
      tops.length ? 'The topics that matter most to ' + nm + ' and its stakeholders are ' + tops.map(lc).join(', ').replace(/, ([^,]*)$/, ' and $1') + '. They shape where effort and investment go next, and this report shows how each is being managed.' : '',
      'Taken together, the results show an organisation that measures what matters, is open about where it stands, and is building the systems and evidence that credible sustainability reporting depends on.'
    ].filter(Boolean).join('\n\n');
    var pri = gaps.slice(0, 3).map(function (g) { return '- ' + String(g).trim().replace(/\.$/, ''); });
    if (tops.length) pri.push('- Keep ' + lc(tops[0]) + (tops[1] ? ' and ' + lc(tops[1]) : '') + ' at the centre of strategy, with clear owners and targets');
    pri.push(/limited|reasonable/i.test(o.assurance || '') ? '- Build on ' + lc(o.assurance) + ' and strengthen the evidence behind every figure' : '- Prepare the evidence trail for external assurance of the key figures');
    pri.push('- Engage stakeholders through the year, not only at reporting time');
    var ahead = [
      'Looking ahead, ' + nm + ' will keep integrating sustainability into its strategy and decisions, building on this year\'s progress and carrying the same discipline into the next reporting cycle.',
      'Our priorities for the year ahead:\n' + pri.join('\n'),
      'We will report on our progress against these priorities openly and each year, so that investors, employees, customers and communities can see where we are heading and hold us to it.'
    ].join('\n\n');
    return { conclusion: S.conclusion || conc, ahead: S.looking_ahead || ahead };
  }
  // 🖼 each achievement's photos side by side with their captions, drawn once before a document is made (an image block for the studio)
  var ACHCOL = {};
  function achCollages(snap) {
    ACHCOL = {}; var L = ((snap && snap.achieve) || []).filter(function (x) { return (x.photos || []).length; }).slice(0, 10);
    return Promise.all(L.map(function (a) { return Promise.all(a.photos.map(function (p) { return imgLoad(snap.id, p.id).then(function (u) { return u ? new Promise(function (ok) { var im = new Image(); im.onload = function () { ok({ im: im, cap: p.cap }); }; im.onerror = function () { ok(null); }; im.src = u; }) : null; }); }))
      .then(function (P) { P = P.filter(Boolean); if (!P.length) return; var n = P.length, pw = 640, ph = 440, cap = P.some(function (x) { return x.cap; }) ? 70 : 0, gap = 24, W = n * pw + (n - 1) * gap, H = ph + cap, cv = document.createElement('canvas'); cv.width = W; cv.height = H; var g = cv.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, W, H);
        P.forEach(function (x, i) { var im = x.im, k = Math.max(pw / im.width, ph / im.height), sw = pw / k, sh = ph / k; g.drawImage(im, (im.width - sw) / 2, (im.height - sh) / 2, sw, sh, i * (pw + gap), 0, pw, ph);   // cropped to fill, centred
          if (x.cap) { g.fillStyle = '#334155'; g.font = '500 26px Poppins, Arial, sans-serif'; g.textAlign = 'left'; var t = x.cap; while (g.measureText(t).width > pw - 8 && t.length > 4) t = t.slice(0, -2); if (t !== x.cap) t = t.replace(/.$/, '…'); g.fillText(t, i * (pw + gap) + 4, ph + 44); } });
        ACHCOL[a.id] = { t: 'image', title: a.what, url: cv.toDataURL('image/jpeg', 0.88), iw: W, ih: H, maxH: n === 1 ? 95 : 70 }; }); })).catch(function () { /* a document without the photos rather than none */ });
  }
  function avoidTab() {
    var L = V.e.avoid || [], calcs = {}; (V.calc.avoid.items || []).forEach(function (x) { calcs[x.id] = x.t; });
    var head = '<span>Project or solution</span><span>Kind</span><span>Status</span><span class="r">tCO2e</span><span></span>';
    var line = function (x) { return '<span class="n">' + esc(x.name || 'Untitled') + '</span><span class="muted">' + esc(x.cat || '') + '</span><span><span class="pill' + (x.status === 'Delivered' ? ' t-green' : '') + '">' + esc(x.status || '') + '</span>' + (x.verify === 'Third-party verified' ? ' <span class="pill t-green">Verified</span>' : '') + '</span><span class="r"><b>' + (calcs[x.id] != null ? nf(calcs[x.id], 1) : '–') + '</b></span>'; };
    var ed = function (x, i) { var sg = sdgFor(x.name, x.cat); return '<div class="esg-form esg-form-4" data-avi="' + i + '"><label class="full">Name' + inp('data-av', 'name', x.name, ' maxlength="120"') + '</label><label>Kind<select data-av="cat">' + opts(SC.avoidCats, x.cat) + '</select></label><label>Status<select data-av="status">' + opts(SC.avoidStatus, x.status) + '</select></label><label>Verification<select data-av="verify">' + opts(SC.avoidVerify, x.verify) + '</select></label><label class="full">Where the saving happens<select data-av="where"><option value="">Work it out from the kind and name</option>' + opts(SC.avoidWhere || [], x.where) + '</select></label><label>SDG' + inp('data-av', 'sdg', x.sdg, ' maxlength="60" placeholder="' + (sg ? 'Suggested: ' + sg : 'e.g. SDG 7') + '"') + (x.sdgAuto && x.sdg ? '<small class="muted">✨ from the name: change it if needed</small>' : '') + '</label>' +
      '<label class="full">Baseline: what would have happened without it' + inp('data-av', 'baseline', x.baseline, ' maxlength="240"') + '</label>' +
      '<label>Quantity' + numIn('data-av', 'qty', x.qty) + '</label><label>Unit' + inp('data-av', 'unit', x.unit, ' maxlength="30" placeholder="MWh, km, t…"') + '</label><label>Baseline factor' + numIn('data-av', 'base', x.base, 'kgCO2e/unit') + '</label><label>Solution factor' + numIn('data-av', 'sol', x.sol, 'kgCO2e/unit') + '</label>' +
      '<label>Attributed to you' + numIn('data-av', 'attr', x.attr == null ? 100 : x.attr, '%') + '</label><label class="full">Notes' + inp('data-av', 'note', x.note, ' maxlength="400"') + '</label></div><div class="row" style="justify-content:flex-end;margin-top:8px"><button class="btn btn-sm" type="button" data-avdel="' + i + '">🗑 Remove</button></div>'; };
    return '<div class="esg-split"><div><div class="card"><div class="row"><h3 style="margin:0">Avoided emissions</h3><span class="sp"></span><select id="avTpl" aria-label="Add from a template"><option value="">＋ Add from a template…</option>' + SC.avoidTemplates.map(function (t, i) { return '<option value="' + i + '">' + esc(t.name) + '</option>'; }).join('') + '</select><button class="btn btn-sm btn-gold" type="button" id="avAdd">＋ Add</button> <button class="btn btn-sm" type="button" id="avSolar" title="Champ works out your solar from Data by month: solar exported to the grid is an avoided emission; solar used on site is a reduction already inside Scope 2. Each at its country\'s grid factor.">✨ Ask Champ: solar from my data</button></div>' +
      '<p class="muted" style="font-size:13px;margin:8px 0 0">Emissions your projects, products and services avoid compared with what would have happened otherwise. Claim only the share that is yours. Press a line to edit it.</p></div>' +
      rowList('avoid', L, head, line, ed, 'No avoided emissions recorded yet. Add one, or start from a template.') + '</div><div><div class="card" id="esgLive">' + avoidSummary() + '</div></div></div>';
  }
  /* ---------- 🎫 carbon credits: the register, with integrity checks (ICVCM CCP, corresponding adjustments) and how each is used ---------- */
  function creditsSummary() {
    var a = V.calc.avoid, P = V.calc.price, uses = Object.keys(P.byUse || {});
    return '<h3>Carbon credits</h3><div class="esg-big"><b>' + nf(a.credits) + '</b><span>tCO2e of credits retired</span></div>' + meter([['High quality', P.highQualityPct || 0, 100]]) + kvHtml([['Of which removals', tco(a.removals)], ['Avoidance credits', tco(a.credits - a.removals)], ['Your gross footprint', tco(V.calc.em.total)]]) +
      (uses.length ? '<h4 style="margin:12px 0 6px">How they are used</h4>' + bars(uses.map(function (k) { return [k, P.byUse[k]]; }), 't') : '') +
      '<div class="esg-gaps esg-rule"><b>Claiming credits</b><ul><li>Report gross emissions first; credits sit beside them (GHG Protocol, IFRS S2 §36(e), ESRS E1-7).</li><li><b>Quality</b>: prefer credits with the ICVCM CCP label; for compliance or a national claim, a corresponding adjustment.</li><li><b>Claims</b>: SBTi V2 treats credits as an ongoing emissions responsibility, never a substitute for cuts; only <b>removals</b> neutralise residual emissions at net zero. VCMI sets the claim tiers; ISO 14068-1 sets carbon-neutral claims.</li><li>Compliance use: Singapore up to 5% of taxable emissions (eligible ICCs); Japan GX-ETS up to 10% (J-Credits, JCM); Australia Safeguard (ACCUs, SMCs).</li></ul></div>';
  }
  function creditsTab() {
    var L = V.e.credits || [], Q = {}; (V.calc.price.credits || []).forEach(function (x) { Q[x.id] = x; });
    var head = '<span>Project</span><span>Type · standard</span><span>Use</span><span class="r">tCO2e</span><span></span>';
    var line = function (x) { var q = Q[x.id] || { flags: [] }; return '<span class="n">' + esc(x.project || 'Untitled') + '<small class="muted">' + esc([x.registry, x.vintage].filter(Boolean).join(' · ')) + '</small></span><span class="muted">' + esc(x.type || '') + (x.std ? '<small>' + esc(x.std) + '</small>' : '') + '</span><span>' + esc(x.use || '') + '<small>' + (q.flags.length ? '<span class="t-amber">⚠ ' + esc(q.flags[0]) + (q.flags.length > 1 ? ' +' + (q.flags.length - 1) : '') + '</span>' : '<span class="t-green">✓ Checks passed</span>') + '</small></span><span class="r"><b>' + nf(x.t) + '</b></span>'; };
    var ed = function (x, i) { var q = Q[x.id] || { flags: [] }; return '<div class="esg-form esg-form-4" data-cri="' + i + '"><label class="full">Project' + inp('data-cr', 'project', x.project, ' maxlength="140"') + '</label>' +
      '<label>Type<select data-cr="type">' + opts(SC.creditTypes, x.type) + '</select></label><label>Standard<select data-cr="std"><option value="">–</option>' + opts(SC.creditStds, x.std) + '</select></label><label>Registry' + inp('data-cr', 'registry', x.registry, ' maxlength="60" placeholder="Verra, ACCU register…"') + '</label><label>Vintage' + inp('data-cr', 'vintage', x.vintage, ' maxlength="10"') + '</label>' +
      '<label>Retired' + numIn('data-cr', 't', x.t, 'tCO2e') + '</label><label>Cost' + numIn('data-cr', 'cost', x.cost, (V.e.org || {}).currency || '') + '</label><label>ICVCM CCP label<select data-cr="ccp">' + opts(['Unknown', 'Yes', 'No'], x.ccp) + '</select></label><label>Corresponding adjustment<select data-cr="ca">' + opts(['Unknown', 'Yes', 'No', 'Not needed'], x.ca) + '</select></label>' +
      '<label class="full">Use and claim<select data-cr="use">' + opts(SC.creditUses, x.use) + '</select></label><label class="full">Purpose' + inp('data-cr', 'purpose', x.purpose, ' maxlength="200"') + '</label></div>' +
      (q.flags.length ? '<div class="esg-gaps"><b>Integrity checks</b><ul>' + q.flags.map(function (f) { return '<li>' + esc(f) + '</li>'; }).join('') + '</ul></div>' : '<div class="esg-gaps esg-rule"><b>✓ Integrity checks passed</b></div>') +
      '<div class="row" style="justify-content:flex-end;margin-top:8px"><button class="btn btn-sm" type="button" data-crdel="' + i + '">🗑 Remove</button></div>'; };
    return '<div class="esg-split"><div><div class="card"><div class="row"><h3 style="margin:0">Carbon credits retired</h3><span class="sp"></span><button class="btn btn-sm btn-gold" type="button" id="crAdd">＋ Add credits</button></div><p class="muted" style="font-size:13px;margin:8px 0 0">The credits retired for this reporting year, kept apart from the emissions inventory, each checked for quality and for how it may be claimed. Press a line to edit it.</p></div>' +
      rowList('credits', L, head, line, ed, 'No credits recorded for this year.') + '</div><div><div class="card" id="esgLive">' + creditsSummary() + '</div></div></div>';
  }
  /* ---------- 💱 pricing and CBAM: sub-tabs for border adjustments, carbon prices and the frameworks ---------- */
  var SUBS = [['cbam', 'Border adjustments (CBAM)'], ['prices', 'Carbon prices & taxes'], ['frame', 'Frameworks']];
  function pricingTab() {
    var sub = (V.subs || {}).pricing || 'cbam';
    return subBar(SUBS, sub, 'Carbon pricing') +
      (sub === 'prices' ? pricesSub() : sub === 'frame' ? frameSub() : cbamSub());
  }
  function subBar(SUBS, sub, label) {
    return '<div class="esg-sub" role="tablist" aria-label="' + esc(label) + '">' + SUBS.map(function (x) { return '<button type="button" role="tab" class="' + (sub === x[0] ? 'on' : '') + '" aria-selected="' + (sub === x[0]) + '" data-sub="' + x[0] + '">' + esc(x[1]) + '</button>'; }).join('') + '</div>';
  }
  function pricingSummary() {
    var P = V.calc.price, f = function (n, c) { return n == null ? '–' : (c === 'EUR' ? '€' : c === 'GBP' ? '£' : '') + nf(n) + (c && c !== 'EUR' && c !== 'GBP' ? ' ' + c : ''); };
    return '<h3>Carbon cost exposure</h3>' + kvHtml([['EU CBAM (' + P.cbamYear + ', CBAM factor ' + P.cbamFactor + '%)', f(P.cbamEU, 'EUR')], ['UK CBAM', f(P.cbamUK, 'GBP')], ['Embedded emissions in CBAM goods', nf(P.cbamEmb) + ' tCO2e'],
      ['Carbon taxes and ETS', P.exp.length ? P.exp.map(function (x) { return f(x.cost, x.cur); }).join(' + ') : '–'], ['Internal carbon price', P.icp != null ? nf(P.icp) + ' per tCO2e · shadow cost ' + f(P.shadow) : 'Not set (Climate risk tab)']]);
  }
  function cbamSub() {
    var P = V.calc.price, pr = V.e.pricing || {}, C = {}; (P.cbam || []).forEach(function (x) { C[x.id] = x; });
    var head = '<span>Goods</span><span>Market · CN code</span><span>Tonnes</span><span class="r">Est. cost</span><span></span>';
    var line = function (x) { var c = C[x.id] || {}; return '<span class="n">' + esc(x.good) + '<small class="muted">' + esc(x.dest || '') + '</small></span><span>' + esc(x.market) + ' CBAM' + (x.cn ? ' · ' + esc(x.cn) : '') + '<small class="muted">' + esc(x.sv || '') + '</small></span><span>' + nf(x.tonnes) + ' t<small class="muted">' + (c.emb != null ? nf(c.emb) + ' tCO2e embedded' : '') + '</small></span><span class="r"><b>' + (c.cost != null ? (c.cur === 'GBP' ? '£' : '€') + nf(c.cost) : '–') + '</b></span>'; };
    var ed = function (x, i) { var c = C[x.id] || {}; return '<div class="esg-form esg-form-4" data-cbi="' + i + '"><label>Market<select data-cb="market">' + opts(['EU', 'UK'], x.market) + '</select></label><label>Goods<select data-cb="good">' + opts(SC.cbamGoods, x.good) + '</select></label><label>CN code' + inp('data-cb', 'cn', x.cn, ' maxlength="20" placeholder="e.g. 7308"') + '</label><label>Emissions data<select data-cb="sv">' + opts(['Default values', 'Actual (verified)'], x.sv) + '</select></label>' +
      '<label class="full">What and where' + inp('data-cb', 'dest', x.dest, ' maxlength="80" placeholder="e.g. steel racking to Rotterdam"') + '</label>' +
      '<label>Quantity' + numIn('data-cb', 'tonnes', x.tonnes, 't') + '</label><label>Specific embedded emissions' + numIn('data-cb', 'see', x.see, 'tCO2e/t') + '</label><label>CBAM benchmark' + numIn('data-cb', 'bench', x.bench, 'tCO2e/t') + '</label><label>Carbon price paid at origin' + numIn('data-cb', 'paid', x.paid, x.market === 'UK' ? '£/t' : '€/t') + '</label></div>' +
      '<p class="muted" style="font-size:12px;margin:6px 0 0">' + (x.market === 'EU' ? 'Certificates = embedded emissions − benchmark × tonnes × the free allocation still given (' + (100 - P.cbamFactor) + '% in ' + P.cbamYear + '). Leave the benchmark blank to see the gross figure.' : 'UK CBAM taxes the embodied direct emissions at the published UK CBAM rate.') + (c.cost != null ? ' Estimate: <b>' + (c.cur === 'GBP' ? '£' : '€') + nf(c.cost) + '</b> on ' + nf(c.liable) + ' tCO2e.' : '') + '</p>' +
      '<div class="row" style="justify-content:flex-end;margin-top:8px"><button class="btn btn-sm" type="button" data-cbdel="' + i + '">🗑 Remove</button></div>'; };
    return '<div class="esg-split"><div><div class="card"><div class="row"><h3 style="margin:0">Goods covered by a border adjustment</h3><span class="sp"></span><button class="btn btn-sm btn-ai" type="button" data-prai title="Suggest the CBAM goods and carbon prices that may apply">✨ Fill with AI</button><button class="btn btn-sm btn-gold" type="button" id="cbAdd">＋ Add goods</button></div>' +
      '<p class="muted" style="font-size:13px;margin:8px 0 10px">Iron and steel, aluminium, cement, fertilisers, hydrogen (and electricity, EU only) that you export to or import into the EU or the UK, or handle as a customs representative. The price is your assumption: the EU price follows EU ETS auctions, the UK rate is published quarterly.</p>' +
      '<div class="esg-form esg-form-4"><label>EU certificate price' + numIn('data-pv', 'euaPrice', pr.euaPrice, '€/tCO2e') + '</label><label>UK CBAM rate' + numIn('data-pv', 'ukRate', pr.ukRate, '£/tCO2e') + '</label><label style="grid-column:span 2">EU CBAM factor<span class="esg-fixed">' + P.cbamFactor + '% in ' + P.cbamYear + ' (2.5% 2026 → 100% 2034)</span></label></div></div>' +
      rowList('cbam', pr.cbam || [], head, line, ed, 'No CBAM goods recorded. Add the goods you ship to or bring into the EU or the UK.') + '</div>' +
      '<div><div class="card" id="esgLive">' + live('pricing') + '</div></div></div>';
  }
  // ✨ the AI suggests CBAM goods and carbon price exposures from the industry, country and figures; the ticked ones are added
  function pricingAi() {
    if (!M.esgAi) return toast('Reload the page to use the AI.', true);
    var id = V.id, cur = (V.e.org || {}).currency || '', sch = {}; (SC.schemes || []).forEach(function (x) { sch[x.id] = x.name; });
    flush().then(function () { M.esgAi.pick({ title: '✨ Carbon pricing and CBAM with AI', intro: 'Champ looks at the industry, the countries and the figures for border adjustments (CBAM) and carbon taxes or trading schemes that may apply.',
      payload: { mode: 'esgSuggest', esg: id, what: 'pricing' },
      rows: function (r) { return (r.cbam || []).map(function (x) { return { value: { k: 'cbam', x: x }, html: '<b>' + esc(x.market) + ' CBAM · ' + esc(x.good) + '</b>' + (x.dest ? ' – ' + esc(x.dest) : '') + (x.tonnes != null ? ' · ' + nf(x.tonnes) + ' t' : '') + '<small>' + esc(x.why || '') + (x.note ? ' To confirm: ' + esc(x.note) : '') + '</small>' }; })
        .concat((r.exp || []).map(function (x) { return { value: { k: 'exp', x: x }, html: '<b>' + esc(sch[x.scheme] || x.scheme) + '</b> – ' + esc(x.site) + (x.covered != null ? ' · ' + nf(x.covered) + ' tCO2e' : '') + (x.price != null ? ' at ' + nf(x.price) + ' ' + esc(x.cur || cur) : '') + '<small>' + esc(x.why || '') + (x.note ? ' To confirm: ' + esc(x.note) : '') + '</small>' }; })); },
      apply: function (L) { if (V.id !== id) throw new Error('Open the report again: you moved to another one.'); var P = V.e.pricing = V.e.pricing || {}; P.cbam = P.cbam || []; P.exp = P.exp || [];
        L.forEach(function (o) { var used = {}, nid0 = 'N' + rid().slice(0, 14).toUpperCase(); P.cbam.concat(P.exp).forEach(function (y) { used[y.id] = 1; }); while (used[nid0]) nid0 = 'N' + rid().slice(0, 14).toUpperCase(); var x = Object.assign({}, o.x, { id: nid0 }); delete x.why; if (o.k === 'cbam') P.cbam.push(x); else P.exp.push(x); }); touch('pricing'); body(); return L.length; } }); }, function (e) { toast('Your latest changes are not saved yet, so the AI would read older figures: ' + ((e && e.message) || 'try again'), true); });
  }
  function pricesSub() {
    var P = V.calc.price, pr = V.e.pricing || {}, prices = SC.schemes.filter(function (x) { return x.kind === 'Carbon price'; }), E2 = {}; (P.exp || []).forEach(function (x) { E2[x.id] = x; });
    var head = '<span>Facility or entity</span><span>Scheme</span><span>Liable tCO2e</span><span class="r">Est. cost</span><span></span>';
    var nm = function (id) { return ((SC.schemes.filter(function (s) { return s.id === id; })[0]) || {}).name || 'Choose a scheme'; };
    var line = function (x) { var c = E2[x.id] || {}; return '<span class="n">' + esc(x.site || 'Untitled') + '</span><span class="muted">' + esc(nm(x.scheme)) + '</span><span>' + nf(c.liable) + '</span><span class="r"><b>' + (c.cost != null ? nf(c.cost) + ' ' + esc(x.cur) : '–') + '</b></span>'; };
    var ed = function (x, i) { return '<div class="esg-form esg-form-4" data-exi="' + i + '"><label class="full">Facility or entity' + inp('data-ex', 'site', x.site, ' maxlength="120"') + '</label><label style="grid-column:span 2">Scheme<select data-ex="scheme"><option value="">Choose…</option>' + prices.map(function (s) { return '<option value="' + s.id + '"' + (s.id === x.scheme ? ' selected' : '') + '>' + esc(s.name) + '</option>'; }).join('') + '</select></label>' +
      '<label>Covered emissions' + numIn('data-ex', 'covered', x.covered, 'tCO2e') + '</label><label>Baseline or free allowance' + numIn('data-ex', 'baseline', x.baseline, 'tCO2e') + '</label><label>Price' + numIn('data-ex', 'price', x.price, 'per tCO2e') + '</label><label>Currency' + inp('data-ex', 'cur', x.cur, ' maxlength="6"') + '</label><label>Met with credits' + numIn('data-ex', 'offsetPct', x.offsetPct, '%') + '</label>' +
      '<label class="full">Notes' + inp('data-ex', 'note', x.note, ' maxlength="300"') + '</label></div><div class="row" style="justify-content:flex-end;margin-top:8px"><button class="btn btn-sm" type="button" data-exdel="' + i + '">🗑 Remove</button></div>'; };
    return '<div class="esg-split"><div><div class="card"><div class="row"><h3 style="margin:0">Carbon taxes and emissions trading</h3><span class="sp"></span><button class="btn btn-sm btn-ai" type="button" data-prai title="Suggest the carbon taxes and trading schemes that may apply">✨ Fill with AI</button><button class="btn btn-sm btn-gold" type="button" id="exAdd">＋ Add</button></div>' +
      '<p class="muted" style="font-size:13px;margin:8px 0 0">Facilities covered by a carbon tax or an ETS, for example a Safeguard facility above its baseline, a Singapore facility over 25,000 t, or a GX-ETS company. The cost is the emissions above the baseline × the price, less the share met with eligible credits.</p></div>' +
      rowList('exp', pr.exp || [], head, line, ed, 'No facility is covered by a carbon tax or ETS yet.') + '</div><div><div class="card" id="esgLive">' + live('pricing') + '</div></div></div>';
  }
  function frameSub() {
    var on = (V.e.pricing || {}).schemes || [], kinds = ['Border adjustment', 'Carbon price', 'Crediting', 'Integrity'];
    return '<div class="card"><h3 style="margin-top:0">Carbon pricing and credit frameworks</h3><p class="muted" style="font-size:13px;margin:0 0 6px">Tick the ones that apply to you; they shape the report\'s carbon pricing section and Champ\'s advice. Status as checked in November 2026: confirm the details before you report.</p>' +
      kinds.map(function (k) { return '<h4 class="esg-kh">' + esc(k === 'Border adjustment' ? 'Border adjustments' : k === 'Carbon price' ? 'Carbon taxes and emissions trading' : k === 'Crediting' ? 'Where credits come from' : 'Credit quality and claims') + '</h4><div class="esg-stds">' + SC.schemes.filter(function (x) { return x.kind === k; }).map(function (x) { var c = on.indexOf(x.id) >= 0;
        return '<label class="esg-stdc' + (c ? ' on' : '') + '"><input type="checkbox" data-sch="' + x.id + '"' + (c ? ' checked' : '') + '><div><b>' + esc(x.name) + '</b><div class="esg-std-m"><span class="pill">' + esc(x.region) + '</span><span class="pill t-green">' + esc(x.status) + '</span></div><small class="muted">' + esc(x.note) + '</small><small><b>Credits:</b> ' + esc(x.credits) + '</small></div></label>'; }).join('') + '</div>'; }).join('') + '</div>';
  }
  /* ---------- 📁 records: the registry, the documents written, every change ---------- */
  function recordsTab() {
    var e = V.e, c = V.calc;
    return '<div class="esg-split"><div class="card"><h3 style="margin-top:0">Registry</h3>' + kvHtml([['Scoring method', c.method], ['Factor set', c.em.setLabel + ' (indicative defaults; overrides kept with the data)'], ['Standards', (e.std || []).map(function (s) { return (SC.std[s] || {}).name || s; }).join('; ')], ['Created', when(e.created) + ' by ' + (e.by || '')], ['Last change', when(e.updated)], ['Version of the data', 'rev ' + e.rev]]) +
      '<p class="muted" style="font-size:12.5px">The design, the scoring rules, the standards list and the plan for the next versions are kept in the code base, in <b>docs/ESG-REGISTRY.md</b>.</p>' +
      '<h4>Documents written</h4>' + ((e.docs || []).length ? '<table class="tbl esg-tbl"><thead><tr><th>Document</th><th>Version</th><th>Written</th><th>By</th><th>Tokens</th></tr></thead><tbody>' + e.docs.map(function (d) { return '<tr><td>' + (d.kind === 'report' ? 'ESG report' : 'Sustainability statement') + (d.partial ? ' <span class="pill t-amber">' + esc(d.partial) + '</span>' : '') + '</td><td>v' + d.ver + '</td><td>' + esc(when(d.at)) + '</td><td>' + esc(d.by || '') + '</td><td>' + nf(d.tokens) + '</td></tr>'; }).join('') + '</tbody></table>' : '<p class="muted">None yet.</p>') +
      '</div><div class="card"><h3 style="margin-top:0">Change log</h3>' + ((e.log || []).length ? '<ul class="esg-log">' + e.log.slice(0, 80).map(function (l) { return '<li><small class="muted">' + esc(when(l.at)) + ' · ' + esc(l.by || '') + '</small><div>' + esc(l.what) + '</div></li>'; }).join('') + '</ul>' : '<p class="muted">No changes yet.</p>') + '</div></div>';
  }

  /* ---------- 📄 the Sustainability Statement and the ESG Report ---------- */
  var THEME = 'forest', PHOTOS = {}, MAGST = (function () { try { return localStorage.getItem('champ-mag-style') || 'national'; } catch (e) { return 'national'; } })();
  // 📰 the magazine styles, each shown as its cover and a chapter page (sample text, drawn artwork) before anyone chooses
  // 🎨 the client's own style (studied from their template): its logo and font files loaded, then given to the magazine
  function brandPrep(e) { e = e || V.e; var m = ((e || {}).brand || {}).mag, lg = ((e || {}).brand || {}).logo;
    if (!M.mag) return Promise.resolve(); if (!m) { M.mag.setBrand(null); return Promise.resolve(); }
    var font = function (f) { return f ? api('esgFontGet', { id: e.id, font: f }).then(function (r) { return r.url; }, function () { return null; }) : Promise.resolve(null); };
    return Promise.all([lg ? imgLoad(e.id, lg) : null, font(m.fontH), font(m.fontB)]).then(function (x) { M.mag.setBrand(Object.assign({}, m, { logoUrl: x[0] || '', fontH: x[1] || '', fontB: x[2] || '' })); }); }
  function brandStudio() {
    var e = V.e, id = e.id, m = (e.brand || {}).mag || null, lg = (e.brand || {}).logo;
    var font = function (f) { return f ? api('esgFontGet', { id: id, font: f }).then(function (r) { return r.url; }, function () { return null; }) : Promise.resolve(null); };
    Promise.all([lg ? imgLoad(id, lg) : null, font(m && m.fontH), font(m && m.fontB)]).then(function (x) {
      M.magStyle.open({ name: (e.org || {}).name || '', current: m, logoUrl: x[0] || '', fontHUrl: x[1], fontBUrl: x[2],
        onRemove: function () { V.e.brand = Object.assign({}, V.e.brand, { mag: null }); touch('brand'); M.mag.setBrand(null); if (MAGST === 'brand') { MAGST = 'national'; try { localStorage.setItem('champ-mag-style', MAGST); } catch (x2) { /* this page only */ } } toast('Your style was removed: the logo stays for the back cover'); body(); },
        onSave: function (r) {
          var put = function (k) { var f = r.fonts[k]; if (!f) return Promise.resolve(''); if (f.id && !f.file) return Promise.resolve(f.id); return api('esgFontPut', { id: id, data: f.url }).then(function (x2) { return x2.font; }); };
          var old = (V.e.brand || {}).logo;
          return Promise.all([r.logo ? api('esgImgPut', { id: id, data: r.logo }).then(function (x2) { IMGC[x2.img] = r.logo; return x2.img; }) : Promise.resolve(old || ''), put('H'), put('B')]).then(function (x2) {
            if (V.e.id !== id) return;
            V.e.brand = Object.assign({}, V.e.brand, { logo: x2[0], mag: Object.assign({}, r.style, { fontH: x2[1], fontB: x2[2] }) }); touch('brand');
            if (r.logo && old && old !== x2[0]) flush().then(function () { return api('esgImgDel', { id: id, img: old }); }).catch(function () { /* deleted with the report */ });
            MAGST = 'brand'; try { localStorage.setItem('champ-mag-style', MAGST); } catch (x3) { /* this page only */ }
            return brandPrep(V.e).then(function () { toast('“' + (r.style.name || 'Your style') + '” saved and chosen for the Magazine PDF'); body(); });
          });
        } });
    });
  }
  function magBox() {
    if (!M.mag) return '';
    var bm = ((V.e || {}).brand || {}).mag;
    if (!bm && MAGST === 'brand') MAGST = 'national';
    return '<details class="card mag-box" id="dMagBox"><summary><b>📰 Magazine styles</b> <span class="muted" style="font-size:12.5px">for the Magazine PDF · chosen: <b id="dMagName">' + esc((M.mag.styles().filter(function (x) { return x.id === MAGST; })[0] || {}).name || '') + '</b> · the AI picks the photos (up to 20, free to use) unless you add your own</span></summary>' +
      '<div class="row" style="gap:8px;align-items:center;flex-wrap:wrap;margin:8px 0"><button type="button" class="btn btn-sm btn-gold" id="dMagOwn">🎨 ' + (bm ? 'Change your own style' : 'Your own style from a template') + '</button><span class="muted" style="font-size:12.5px">' + (bm ? '“' + esc(bm.name) + '”, studied from ' + esc(bm.from || 'your template') : 'Upload a past report or brand template: Champ uses its colours, fonts and your complete logo.') + '</span></div>' +
      '<div class="mag-grid">' + M.mag.styles().map(function (x) { return '<button type="button" class="mag-pick' + (x.id === MAGST ? ' on' : '') + '" data-mag="' + x.id + '" aria-pressed="' + (x.id === MAGST) + '"><span class="mag-thumbs"><iframe tabindex="-1" aria-hidden="true" loading="lazy" data-magprev="' + x.id + '"></iframe></span><b>' + esc(x.name) + '</b><small>' + esc(x.about) + '</small></button>'; }).join('') + '</div></details>';
  }
  function wireMag() {
    var box = $('#dMagBox'); if (!box) return;
    if ($('#dMagOwn')) $('#dMagOwn').onclick = function (ev) { ev.preventDefault(); if (!M.magStyle) return toast('The style studio did not load: reload the page.', true); brandStudio(); };
    var fillPrev = function () { box.querySelectorAll('[data-magprev]').forEach(function (f) { if (f.getAttribute('data-done')) return; f.setAttribute('data-done', '1'); try { f.srcdoc = M.mag.preview(f.getAttribute('data-magprev'), 2).replace('</style>', '.pg{margin:0 6px 0 0!important;display:inline-block;vertical-align:top;box-shadow:none!important;white-space:normal}body{background:transparent!important;white-space:nowrap}</style>'); } catch (e) { /* no preview */ } }); };
    box.addEventListener('toggle', function () { if (box.open) M.studio._.fonts().then(fillPrev, function () { toast('The report fonts did not load: the samples use the browser\'s fonts.'); fillPrev(); }); });
    box.querySelectorAll('[data-mag]').forEach(function (b) { b.onclick = function () { MAGST = b.getAttribute('data-mag'); try { localStorage.setItem('champ-mag-style', MAGST); } catch (e) { /* kept for this page only */ }
      box.querySelectorAll('[data-mag]').forEach(function (x) { var on = x === b; x.classList.toggle('on', on); x.setAttribute('aria-pressed', String(on)); }); $('#dMagName').textContent = b.querySelector('b').textContent; }; });
  }
  // 📸 photos for the report styles (cover, part pages, chapter bands): made smaller in the browser and kept in this browser for this report
  // photos are kept as { u: picture, c: credit }; older ones were the picture alone
  // 📸 photos for the report: up to 10 general (the cover, part pages and chapter bands, then any chapter) and up to 10 for each of
  //    environment, social and governance (their chapters in the magazine). Made smaller in the browser and kept in this browser
  //    (IndexedDB, room for all 40; photos kept by an older version in localStorage move into General). Each photo is { u: picture, c: credit }.
  var PGROUPS = [['gen', 'General', 'the cover, part pages and chapter bands, then any chapter'], ['E', 'Environment', 'environment and climate chapters'], ['S', 'Social', 'people, safety, rights and community chapters'], ['G', 'Governance', 'board, ethics and risk chapters']], PMAX = 10;
  var emptySet = function () { return { gen: [], E: [], S: [], G: [], back: [], leader: [], team: [], teamN: 4, pins: {} }; }, ONEPIC = { back: 1, leader: 1 }, GMAX = { team: 4 };   // the back cover and the leader's portrait hold one picture each
  var idb = function () { return new Promise(function (ok, no) { if (!window.indexedDB) return no(new Error('no IndexedDB')); var r = indexedDB.open('champ-esg-photos', 1); r.onupgradeneeded = function () { r.result.createObjectStore('p'); }; r.onsuccess = function () { ok(r.result); }; r.onerror = function () { no(r.error); }; }); };
  var idbDo = function (mode, fn) { return idb().then(function (db) { return new Promise(function (ok, no) { var tx = db.transaction('p', mode), rq = fn(tx.objectStore('p')); tx.oncomplete = function () { ok(rq && rq.result); }; tx.onerror = tx.onabort = function () { no(tx.error || new Error('The browser could not keep the photos')); }; }); }); };
  var PLOAD = {};
  function loadPhotos(id) {   // once per report: from IndexedDB, plus any older photos in localStorage
    if (PLOAD[id]) return PLOAD[id];
    var bad = false;
    return (PLOAD[id] = idbDo('readonly', function (st) { return st.get(id); }).catch(function () { bad = true; return null; }).then(function (v) {
      var set = emptySet(); if (bad) set._ro = true; /* could not read what is kept: never write over it */ if (v && typeof v === 'object') PGROUPS.forEach(function (g) { set[g[0]] = (v[g[0]] || []).filter(function (p) { return p && p.u; }).slice(0, PMAX); }); set.back = ((v && v.back) || []).filter(function (p) { return p && p.u; }).slice(0, 1); set.leader = ((v && v.leader) || []).filter(function (p) { return p && p.u; }).slice(0, 1); set.pins = v && v.pins && typeof v.pins === 'object' ? v.pins : {}; set.team = ((v && v.team) || []).filter(function (p) { return p && p.u; }).slice(0, 4); set.teamN = [2, 3, 4].indexOf(+(v && v.teamN)) >= 0 ? +v.teamN : 4;
      var old = null; if (!bad) try { old = JSON.parse(localStorage.getItem('champ-esg-photos:' + id) || 'null'); } catch (e) { old = null; }   /* moved only after the saved ones were read */
      if (Array.isArray(old) && old.length) { set.gen = old.map(function (p) { return typeof p === 'string' ? { u: p, c: '' } : p; }).filter(function (p) { return p && p.u; }).concat(set.gen).slice(0, PMAX);
        idbDo('readwrite', function (st) { return st.put(set, id); }).then(function () { try { localStorage.removeItem('champ-esg-photos:' + id); } catch (e) { /* kept: moved next time */ } }).catch(function () {}); }
      if (!PHOTOS[id]) PHOTOS[id] = set; pullLib(id, PHOTOS[id]); return PHOTOS[id]; }));
  }
  var photoSet = function (id) { return PHOTOS[id] || emptySet(); };
  var photosOf = function (id) { var S = photoSet(id); return S.gen.concat(S.E, S.S, S.G); };   // every photo, general first (the styles use the first three)
  // ☁️ the photos live on the server too (the R2 bucket), so they follow the report to every computer and every member of the team.
  //    Each photo is stored once, by its fingerprint (SHA-256, first 24 hex, the same on both sides); this browser keeps a copy.
  var LIBG = ['gen', 'E', 'S', 'G', 'leader', 'back', 'team'], KNOWN = {}, SYNC = {};
  var sha24 = function (u) { try { return crypto.subtle.digest('SHA-256', new TextEncoder().encode(u)).then(function (b) { return Array.prototype.map.call(new Uint8Array(b), function (x) { return ('0' + x.toString(16)).slice(-2); }).join('').slice(0, 24); }); } catch (e) { return Promise.resolve(''); } };
  var magCache = { get: function (h) { return idbDo('readonly', function (st) { return st.get('mag:' + h); }).catch(function () { return null; }); }, put: function (h, u) { return idbDo('readwrite', function (st) { return st.put(u, 'mag:' + h); }).catch(function () {}); } };
  function syncLib(id, set) {   // up: new photos to the server, then the groups (a moment after the last change)
    clearTimeout(SYNC[id]); SYNC[id] = setTimeout(function () { var K = KNOWN[id] = KNOWN[id] || {}, groups = {}, failed = false;
      var all = []; LIBG.forEach(function (g) { groups[g] = []; (set[g] || []).forEach(function (p, i) { all.push({ g: g, i: i, p: p }); }); });
      var next = function () { var x = all.shift(); if (!x) return Promise.resolve();
        return sha24(x.p.u).then(function (h) { if (h && K[h]) return h; return M.api('esgPhotoLibPut', { id: id, data: x.p.u }).then(function (r) { K[r.h] = 1; magCache.put(r.h, x.p.u); return r.h; }); })
          .then(function (h) { if (h) groups[x.g][x.i] = { h: h, c: x.p.c || '' }; }, function () { failed = true; }).then(next); };
      next().then(function () { LIBG.forEach(function (g) { groups[g] = groups[g].filter(Boolean); }); if (failed) return;
        groups.teamN = set.teamN || 4; return M.api('esgPhotoLibSet', { id: id, groups: groups }); }).catch(function () { /* this browser still has them; the next change tries again */ }); }, 1500);
  }
  function pullLib(id, local) {   // down: the server's photos replace this browser's when the server has a library; else this browser's go up
    return M.api('esgPhotoLib', { id: id }).then(function (r) {
      if (!r || !r.groups) { if (!local._ro && LIBG.some(function (g) { return (local[g] || []).length; })) syncLib(id, local); return; }
      var K = KNOWN[id] = KNOWN[id] || {}, set = emptySet(); set.pins = local.pins || {}; set.teamN = [2, 3, 4].indexOf(+r.groups.teamN) >= 0 ? +r.groups.teamN : (local.teamN || 4);
      return Promise.all(LIBG.map(function (g) { return Promise.all((r.groups[g] || []).map(function (q) { K[q.h] = 1;
        return magCache.get(q.h).then(function (u) { return u || M.api('esgMagPhoto', { id: id, h: q.h }).then(function (x) { if (x && x.url) magCache.put(q.h, x.url); return x && x.url; }, function () { return null; }); }).then(function (u) { return u ? { u: u, c: q.c || '' } : null; }); }))
        .then(function (L) { set[g] = L.filter(Boolean); }); })).then(function () {
        var same = set.teamN === (local.teamN || 4) && LIBG.every(function (g) { var a = local[g] || [], b = set[g]; return a.length === b.length && a.every(function (p, i) { return p.u === b[i].u && (p.c || '') === (b[i].c || ''); }); }); if (same) return;
        PHOTOS[id] = set; if (!local._ro) idbDo('readwrite', function (st) { return st.put(set, id); }).catch(function () {}); if (V.e && V.e.id === id) redraw(); });
    }, function () { /* offline: this browser's photos */ });
  }
  function shrink(src) { return new Promise(function (ok) { var go = function (url) { var im = new Image(); im.onload = function () { var k = Math.min(1, 1400 / Math.max(im.width, im.height)), c = document.createElement('canvas'); c.width = Math.max(1, Math.round(im.width * k)); c.height = Math.max(1, Math.round(im.height * k)); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); ok(c.toDataURL('image/jpeg', 0.8)); }; im.onerror = function () { ok(null); }; im.src = url; };
    if (typeof src === 'string') return go(src); var r = new FileReader(); r.onload = function () { go(r.result); }; r.onerror = function () { ok(null); }; r.readAsDataURL(src); }); }
  var PSKIP = {};
  function photoBox() { var id = V.e.id, S = photoSet(id), n = photosOf(id).length, st = /^(horizon|canopy|atlas|aurora|signal)$/.test(THEME), o = V.e.org || {};
    if (!PHOTOS[id]) { loadPhotos(id).then(function () { if (V.e && V.e.id === id) { var b = $('#dPhotoBox'); if (b) { b.outerHTML = photoBox(); wirePhotos(); } } }); return '<div class="esg-photos" id="dPhotoBox"><p class="muted">Loading your photos…</p></div>'; }   // no adding until the saved ones are in
    var place = function (g, i) { return g === 'gen' ? (['cover', 'part pages', 'chapter bands'][i] || 'a chapter') : ''; };
    return '<div class="esg-photos" id="dPhotoBox"><div style="font-weight:600">Photos for the report <span class="muted" style="font-weight:400">(optional, up to 10 in each group, ' + n + ' of 40)</span></div>' +
      PGROUPS.map(function (g) { var L = S[g[0]], q = PSKIP['q' + g[0] + id] || ([o.industry, { gen: 'sustainability', E: 'environment nature', S: 'people workplace', G: 'boardroom governance' }[g[0]]].filter(Boolean).join(' '));
        return '<div class="esg-phg"><div class="esg-phh"><b>' + esc(g[1]) + '</b> <span class="muted">' + L.length + ' of ' + PMAX + ' · ' + esc(g[2]) + '</span></div>' +
          '<div class="row" style="gap:6px;flex-wrap:wrap;align-items:flex-start">' + L.map(function (p, i) { var pl = place(g[0], i); return '<figure class="esg-phf"><img src="' + esc(p.u) + '" alt="' + esc(g[1]) + ' photo ' + (i + 1) + '" class="esg-ph">' + (pl ? '<figcaption>' + esc(pl) + '</figcaption>' : '') + '<button type="button" class="esg-phx" data-phx="' + g[0] + ':' + i + '" aria-label="Remove ' + esc(g[1]) + ' photo ' + (i + 1) + '">✕</button></figure>'; }).join('') +
          (L.length < PMAX ? '<button class="btn btn-sm" type="button" data-phadd="' + g[0] + '">＋ Add photos</button><input type="file" data-phin="' + g[0] + '" accept="image/*" multiple hidden>' : '') + '</div>' +
          (L.length < PMAX ? '<div class="row" style="gap:6px;flex-wrap:wrap;margin-top:6px"><input data-phq="' + g[0] + '" value="' + esc(q) + '" aria-label="Words to search free ' + esc(g[1].toLowerCase()) + ' photos for" style="flex:1;min-width:160px"><button class="btn btn-sm" type="button" data-phstock="' + g[0] + '">🖼 Find 3 free photos</button></div>' : '') +
          (L.some(function (p) { return p.c; }) ? '<p class="muted" style="font-size:11px;margin:4px 0 0">' + L.map(function (p, i) { return p.c ? (i + 1) + ': ' + esc(p.c) : ''; }).filter(Boolean).join(' · ') + '</p>' : '') + '</div>'; }).join('') +
      (function () { var ld = (S.leader || [])[0], o = (V.e && V.e.org) || {}, r = String(o.contactRole || ''), who = /sustainab/i.test(r) ? 'CSO' : /chief executive|\bceo\b/i.test(r) ? 'CEO' : (o.contact || 'leader');   // 👤 the leader's portrait: opens their message
        return '<div class="esg-phg"><div class="esg-phh"><b>' + esc(who) + (who === 'CEO' || who === 'CSO' ? '\'s photo' : ': photo') + '</b> <span class="muted">opens the ' + (who === 'CSO' ? 'CSO\'s' : who === 'CEO' ? 'CEO\'s' : 'leadership') + ' message' + (o.contact ? ' (' + esc(o.contact) + ')' : '') + ', instead of a stock photo. A portrait in good light works best.</span></div><div class="row" style="gap:6px;flex-wrap:wrap;align-items:flex-start">' +
          (ld ? '<figure class="esg-phf"><img src="' + esc(ld.u) + '" alt="Portrait" class="esg-ph"><figcaption>' + esc(who) + '</figcaption><button type="button" class="esg-phx" data-phx="leader:0" aria-label="Remove the portrait">✕</button></figure>' : '') +
          '<button class="btn btn-sm' + (ld ? '' : ' btn-gold') + '" type="button" data-phadd="leader">' + (ld ? 'Replace' : '＋ Upload the ' + esc(who) + '\'s photo') + '</button><input type="file" data-phin="leader" accept="image/*" hidden></div></div>'; })() +
      (function () { var T = S.team || [], n = S.teamN || 4;   // 👥 our people: up to four consultant photos for the "Our people" chapter (show 2, 3 or 4)
        return '<div class="esg-phg"><div class="esg-phh"><b>Our people: consultants in action</b> <span class="muted">' + T.length + ' of 4 · photos of your consultants at work (site visits, workshops, training), shown with a short caption in “Our people” (ESG Report) and “Social” (Sustainability Statement), in the PDF, Word and magazine. In the magazine, empty places show as frames you can fill with 🖼 Swap photos.</span></div>' +
          '<label style="display:inline-flex;gap:6px;align-items:center;font-size:13px;margin:2px 0 8px">Show <select data-teamn aria-label="How many photos of consultants in action to show">' + [2, 3, 4].map(function (k) { return '<option value="' + k + '"' + (k === n ? ' selected' : '') + '>' + k + '</option>'; }).join('') + '</select> photos</label>' +
          '<div class="row" style="gap:8px;flex-wrap:wrap;align-items:flex-start">' + T.map(function (p, i) { return '<figure class="esg-phf" style="width:150px"><img src="' + esc(p.u) + '" alt="Consultants in action, photo ' + (i + 1) + '" class="esg-ph"><input data-phcap="team:' + i + '" value="' + esc(p.c || '') + '" placeholder="Caption, e.g. Site audit in Puchong" aria-label="Caption for photo ' + (i + 1) + '" style="width:100%;font-size:11px;margin-top:3px"><button type="button" class="esg-phx" data-phx="team:' + i + '" aria-label="Remove photo ' + (i + 1) + '">✕</button></figure>'; }).join('') +
          (T.length < 4 ? '<button class="btn btn-sm" type="button" data-phadd="team">＋ Add photos of consultants at work</button><input type="file" data-phin="team" accept="image/*" multiple hidden>' : '') + '</div></div>'; })() +
      (function () { var bk = (S.back || [])[0], all = photosOf(id);   // 🖼 the back cover: a picture of its own, or one of the photos above
        return '<div class="esg-phg"><div class="esg-phh"><b>Back cover</b> <span class="muted">the last page of both documents, behind the logo</span></div><div class="row" style="gap:6px;flex-wrap:wrap;align-items:flex-start">' +
          (bk ? '<figure class="esg-phf"><img src="' + esc(bk.u) + '" alt="Back cover picture" class="esg-ph"><figcaption>back cover</figcaption><button type="button" class="esg-phx" data-phx="back:0" aria-label="Remove the back cover picture">✕</button></figure>' : '') +
          '<button class="btn btn-sm" type="button" data-phadd="back">' + (bk ? 'Replace' : '＋ Upload a picture') + '</button><input type="file" data-phin="back" accept="image/*" hidden></div>' +
          (all.length ? '<p class="muted" style="font-size:12px;margin:6px 0 4px">…or pick one of the photos above:</p><div class="row" style="gap:4px;flex-wrap:wrap">' + all.slice(0, 40).map(function (p, i) { return '<button type="button" class="esg-phpick' + (bk && bk.u === p.u ? ' on' : '') + '" data-phback="' + i + '" aria-label="Use photo ' + (i + 1) + ' for the back cover"><img src="' + esc(p.u) + '" alt=""></button>'; }).join('') + '</div>' : '') + '</div>'; })() +
      (n ? '<button class="btn btn-sm" type="button" id="dPhotoClr" style="margin-top:6px">Remove all photos</button>' : '') +
      '<p class="muted" style="font-size:12px;margin:6px 0 0">' + (st ? 'This style puts the first three General photos on the cover, the part pages and the chapter bands. ' : 'The five styles (Horizon, Canopy, Atlas, Aurora and Signal) use the first three General photos. ') + 'The magazine uses them all: Environment, Social and Governance photos go to their chapters, General ones to the cover and any chapter left; the AI finds free photos for the rest. Stock photos are free to use (Pexels, or CC0 and public-domain photos from Openverse). Photos are kept with the report (in your R2 storage), so they follow it to every computer.</p></div>';
  }
  var PGEN = {};   // a new pick, a search or "Remove" makes any photos still being prepared stale
  function wirePhotos() {
    var redraw = function () { var b = $('#dPhotoBox'); if (b) { b.outerHTML = photoBox(); wirePhotos(); } },
      keep = function (id, set) { var ro = (PHOTOS[id] || {})._ro; PHOTOS[id] = set; syncLib(id, set); if (ro) { set._ro = true; toast('These photos are used now, but this browser could not open the saved ones, so nothing is saved over them.', true); return; } idbDo('readwrite', function (st) { return st.put(set, id); }).catch(function (e) { toast('These photos are used now, but this browser could not keep them for next time' + (e && e.name === 'QuotaExceededError' ? ' (it is out of space).' : '.'), true); }); },
      put = function (id, g, gen, L, msg) { if (PGEN[id + g] !== gen) return; var set = Object.assign(emptySet(), photoSet(id)); set[g] = (ONEPIC[g] ? L : (set[g] || []).concat(L)).slice(0, ONEPIC[g] ? 1 : GMAX[g] || PMAX); /* the back cover holds one picture: a new one replaces it */ keep(id, set); if (V.e && V.e.id === id) redraw(); if (msg) toast(msg); };
    document.querySelectorAll('[data-phadd]').forEach(function (b) { b.onclick = function () { var i = document.querySelector('[data-phin="' + b.getAttribute('data-phadd') + '"]'); if (i) i.click(); }; });
    document.querySelectorAll('[data-phin]').forEach(function (inp) { inp.onchange = function () { var id = V.e.id, g = inp.getAttribute('data-phin'), gen = PGEN[id + g] = (PGEN[id + g] || 0) + 1, room = ONEPIC[g] ? 1 : (GMAX[g] || PMAX) - (photoSet(id)[g] || []).length, all = [].slice.call(inp.files || []).filter(function (f) { return /^image\//.test(f.type); }), F = all.slice(0, room); if (!F.length) return;
      Promise.all(F.map(shrink)).then(function (L) { L = L.filter(Boolean); if (!L.length) { toast('Those photos could not be read: try JPG or PNG.'); return; } put(id, g, gen, L.map(function (u) { return { u: u, c: '' }; }), L.length + ' photo' + (L.length === 1 ? '' : 's') + ' added' + (all.length > room ? ' (' + (all.length - room) + ' left out: ' + (GMAX[g] || PMAX) + ' in this group)' : '')); }).catch(fail); }; });
    document.querySelectorAll('[data-phx]').forEach(function (b) { b.onclick = function () { var id = V.e.id, k = b.getAttribute('data-phx').split(':'), set = Object.assign(emptySet(), photoSet(id)); PGEN[id + k[0]] = (PGEN[id + k[0]] || 0) + 1; set[k[0]] = set[k[0]].slice(); set[k[0]].splice(Number(k[1]), 1); keep(id, set); redraw(); }; });
    document.querySelectorAll('[data-phcap]').forEach(function (inp) { inp.onchange = function () { var id = V.e.id, k = inp.getAttribute('data-phcap').split(':'), set = Object.assign(emptySet(), photoSet(id)); set[k[0]] = (set[k[0]] || []).map(function (p, i) { return i === +k[1] ? Object.assign({}, p, { c: inp.value.trim().slice(0, 120) }) : p; }); keep(id, set); }; });
    document.querySelectorAll('[data-teamn]').forEach(function (sel) { sel.onchange = function () { var id = V.e.id, set = Object.assign(emptySet(), photoSet(id)); set.teamN = +sel.value; keep(id, set); toast('The magazine shows ' + sel.value + ' photos of your consultants in action'); }; });
    document.querySelectorAll('[data-phback]').forEach(function (b0) { b0.onclick = function () { var id = V.e.id, p = photosOf(id)[+b0.getAttribute('data-phback')]; if (!p) return; var set = Object.assign(emptySet(), photoSet(id)); PGEN[id + 'back'] = (PGEN[id + 'back'] || 0) + 1; set.back = [{ u: p.u, c: p.c || '' }]; keep(id, set); redraw(); toast('That photo is now on the back cover'); }; });
    var clr = $('#dPhotoClr'); if (clr) clr.onclick = function () { var id = V.e.id; M.confirmBox('Remove all photos?', 'Every photo in the four groups is removed from this report, on every computer.', 'Remove all', true).then(function (ok) { if (!ok) return; PGROUPS.forEach(function (g) { PGEN[id + g[0]] = (PGEN[id + g[0]] || 0) + 1; }); keep(id, emptySet()); redraw(); }); };
    document.querySelectorAll('[data-phstock]').forEach(function (sb) { sb.onclick = function () { var id = V.e.id, g = sb.getAttribute('data-phstock'), gen = PGEN[id + g] = (PGEN[id + g] || 0) + 1, qi = document.querySelector('[data-phq="' + g + '"]'), q = ((qi && qi.value) || '').trim(), k = 'q' + g + id, room = PMAX - photoSet(id)[g].length;
      if (q.length < 2) { toast('Type a few words to search for, for example "palm plantation river".'); return; } if (room < 1) return;
      var skip = PSKIP[k] === q ? (PSKIP['s' + g + id] || 0) + 1 : 0; PSKIP[k] = q; PSKIP['s' + g + id] = skip; sb.disabled = true; sb.textContent = '🖼 Finding photos…';
      Promise.all([0, 1, 2].slice(0, room).map(function (i) { return api('esgStockPhoto', { q: q, i: i, skip: skip * 9 }).then(function (r) { return shrink(r.url).then(function (u) { return u ? { u: u, c: r.credit || '' } : null; }); }, function () { return null; }); }))
        .then(function (L) { L = L.filter(Boolean); sb.disabled = false; sb.textContent = '🖼 Find 3 free photos'; if (!L.length) { toast('No free photos came back for "' + q + '". Try other words.'); return; } put(id, g, gen, L, L.length + ' free photo' + (L.length === 1 ? '' : 's') + ' added. Press again for others.'); }).catch(function (e) { sb.disabled = false; fail(e); }); }; });
  }
  function docTab(kind) {
    var N = V.docs[kind], rep = kind === 'report', l = (window.ChampI18n && window.ChampI18n.get && window.ChampI18n.get()) || 'en', L = (window.ChampI18n && window.ChampI18n.langs) || [['en', 'English']], busy = V.ai[V.id + ':' + kind];
    var T = (M.studio && M.studio.themes && M.studio.themes()) || [];
    return '<div class="esg-split"><div class="card"><h3 style="margin-top:0">' + (rep ? '📘 ESG Report' : '📄 Sustainability Statement') + '</h3><p class="muted" style="font-size:13px">' +
      (rep ? 'A full report of about 60 pages in seven parts: introduction and strategy, governance, climate (IFRS S2 / AASB S2 / TCFD), environment, social, performance and roadmap, and reporting standards, with the data tables, charts, the avoided emissions, a content index for each standard you chose, a glossary and an approval page. ✨ Champ writes the narrative in seven parts at once (up to 100,000 tokens, about 3 to 6 minutes).'
        : 'A concise statement of up to 15 pages: the leadership message, basis of preparation, governance, material topics, environment and climate, social, governance performance, avoided emissions, targets and outlook, and a short content index. ✨ Champ writes it in two parts (about 1 to 2 minutes).') + '</p>' +
      nesyBox(N, kind) + '<div class="form" style="margin-top:10px"><label>Language<select id="dLang" data-noi18n>' + L.map(function (x) { return '<option value="' + x[0] + '"' + (x[0] === l ? ' selected' : '') + '>' + esc(x[1]) + '</option>'; }).join('') + '</select></label>' +
      '<label>Colour scheme<select id="dTheme">' + T.map(function (t) { return '<option value="' + t.id + '"' + (t.id === THEME ? ' selected' : '') + '>' + esc(t.name) + '</option>'; }).join('') + '</select></label></div>' + photoBox() +
      '<div class="row" style="gap:6px;margin-top:14px;flex-wrap:wrap"><button class="btn btn-gold" id="dAi" type="button"' + (busy ? ' disabled' : '') + '>' + (busy ? '✨ Writing…' : N ? '✨ Write it again' : '✨ Write with AI') + '</button><button class="btn" id="dPrev" type="button" title="The first two pages in the colour scheme you chose, before you download">👁 Preview 2 pages</button>' + (V.tab === 'report' ? '<button class="btn" id="dXbrl" type="button" title="The figures as Inline XBRL on the EU Voluntary Standard (VS) for SMEs, Basic Module: readable by people and by banks\' and regulators\' systems">🏷 XBRL (VS)</button><button class="btn" id="dXbrlS2" type="button" title="The climate disclosures as Inline XBRL on the IFRS Sustainability Disclosure Taxonomy (IFRS S2)">🌍 XBRL (IFRS S2)</button><button class="btn" id="dXbrlEsrs" type="button" title="The sustainability statement as Inline XBRL on the revised ESRS: ESRS 2 and the topics you mark material (EFRAG\'s draft taxonomy until the final one is out)">🇪🇺 XBRL (ESRS)</button>' : '') + '<button class="btn" id="dPdf" type="button">⬇ PDF</button><button class="btn" id="dDocx" type="button">⬇ Word</button><button class="btn" id="dMag" type="button" title="A designed report: full-page photos chosen by the AI, in the magazine style below">📰 Magazine PDF</button><span class="muted" id="dMsg" style="font-size:12.5px">' + (busy ? '<span class="ask-think">✨ Champ is writing…</span>' : '') + '</span></div>' +
      magBox() + benchBox(N) + teachBox(kind, N) +
      (N && N.rev != null && N.rev < V.e.rev ? '<div class="esg-stale" role="status">⚠ The data has changed since this narrative was written (data version ' + N.rev + ', now ' + V.e.rev + '). The figures, tables and charts use today\'s data, so the text may quote older numbers: <b>write it again</b> before you publish. The documents are marked until you do.</div>' : '') + releaseBox(N) + reviewBtn(N) + checksBox(N) + '<div class="esg-dstate">' + (N ? '✓ Narrative v' + N.ver + ' written ' + esc(when(N.at)) + ' by ' + esc(N.by || '') + ' · ' + nf(N.tokens) + ' tokens' + (N.partial ? ' · <span class="t-amber">' + esc(N.partial) + '</span>' : '') + '. Write it again after you change the data.' : 'No narrative yet: the PDF and Word still work, with the data, charts and tables, and a note where the narrative goes.') + '</div></div>' +
      '<div class="card"><h3 style="margin-top:0">Inside</h3><ol class="esg-toc">' + (rep ? REPORT_TOC : STATEMENT_TOC).map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ol></div></div>';
  }
  // 📚 against the best published reports: this document on the 30-practice scorecard, its peers' median and top quarter, and the gaps leaders do not have
  var BFIX = { c1: 'standards', c2: 'standards', c3: 'material', c4: 'org', c5: 'scope3', st1: 'climate', cl1: 'climate', so1: 'rights', so2: 'community', a2: 'org', q2: 'carbon', q3: 'org', q4: 'resources', q5: 'workforce', t1: 'climate', t2: 'climate', t3: 'achieve', t5: 'climate', m1: 'carbon', m2: 'carbon', m3: 'achieve', b1: 'org', b2: 'ethics', b4: 'org', b5: 'climate', b6: 'climate', g1: 'board', g2: 'board', g3: 'board', g4: 'board', g5: 'ethics' };
  function benchBox(N) {
    var b = N && N.bench; if (!b) return '';
    var tabName = function (t) { var n = ''; GROUPS.forEach(function (g) { g[2].forEach(function (x) { if (x[0] === t) n = x[1]; }); }); return n; };
    var bar = function (v, c) { return v == null ? '' : '<span style="position:absolute;left:' + v + '%;top:-3px;bottom:-3px;width:2px;background:' + c + '"></span>'; };
    var tgt = b.target || 85, togo = Math.max(0, tgt - b.score), road = (b.road || []).map(function (id) { return b.gaps.filter(function (g) { return g.id === id; })[0]; }).filter(Boolean);
    return '<div class="card esg-bench" style="margin-top:12px;padding:12px 14px"><div class="row" style="align-items:center;gap:8px;flex-wrap:wrap"><b>📚 Against leading reports</b><span class="pill" style="font-size:11.5px">' + (togo ? 'Target ' + tgt + ': ' + togo + ' points to go' : '✓ At or above the target of ' + tgt) + '</span><span class="sp"></span><span style="font-size:22px;font-weight:800">' + b.score + '<small class="muted" style="font-size:12px">/100</small></span></div>' +
      (b.cats ? '<div class="row" style="gap:6px;flex-wrap:wrap;margin:8px 0 2px">' + b.cats.filter(function (c) { return !c.na; }).map(function (c) { var full = c.points >= c.weight - 0.05; return '<span class="pill" style="font-size:11.5px;' + (full ? '' : 'opacity:.85') + '" title="' + esc(c.name) + '">' + esc(c.name) + ' ' + c.points + '/' + c.weight + '</span>'; }).join('') + '</div>' : '') +
      (togo && road.length ? '<p style="margin:8px 0 2px;font-size:13px"><b>The road to ' + tgt + '</b> <small class="muted">(the gaps worth the most points first; this report reaches ' + b.reach + ')</small></p><ol style="margin:0 0 6px 18px;padding:0;font-size:13px">' + road.map(function (g) { var t = BFIX[g.id];
        return '<li style="margin:3px 0">' + esc(g.practice) + ' <b>+' + g.pts + '</b>' + (t ? ' <a href="#esg/' + esc(V.id) + '/' + t + '">Fix it in ' + esc(tabName(t)) + '</a>' : g.writing ? ' <small class="muted">· Champ works on this in the writing</small>' : '') + '</li>'; }).join('') + '</ol>' : '') +
      (b.peers ? '<div style="position:relative;height:10px;border-radius:6px;background:rgba(127,127,127,.18);margin:8px 0 4px"><span style="position:absolute;left:0;top:0;bottom:0;width:' + b.score + '%;border-radius:6px;background:#2E8B6E"></span>' + bar(b.median, '#555') + bar(b.top, '#C9A227') + '</div><p class="muted" style="font-size:12.5px;margin:2px 0 8px">Peers: ' + esc(b.group) + ' (' + b.peers + ' report' + (b.peers === 1 ? '' : 's') + ') · median ' + b.median + ' · top quarter ' + b.top + '</p>'
        : b.size && b.size.sme ? '<p class="muted" style="font-size:12.5px;margin:6px 0 8px">🧭 Scored on the ' + esc(b.size.label.toLowerCase()) + '-company pathway (' + esc(b.size.pathway) + '): only practices that fit its size count, and it is compared with companies of its size, not with large companies\' reports. ' + ((b.na || []).length ? (b.na || []).length + ' practices do not apply at this size.' : '') + '</p>'
        : '<p class="muted" style="font-size:12.5px;margin:6px 0 8px">Scored on the 100-point scorecard (8 weighted categories). Add published reports to the benchmark library (🧠 Champ\'s learning) to see the median and top quarter of your peers.</p>') +
      (b.gaps.length && b.peers ? '<p style="margin:4px 0;font-size:13px"><b>What leading reports show that this one does not yet</b></p><ul style="margin:0 0 0 18px;padding:0;font-size:13px">' + b.gaps.slice(0, 6).map(function (g) { var t = BFIX[g.id];
        return '<li style="margin:3px 0">' + esc(g.practice) + (g.leaders != null ? ' <small class="muted">(' + g.leaders + '% of peers)</small>' : '') + (g.ours ? ' <small class="muted">· partly here</small>' : '') + (t ? ' <a href="#esg/' + esc(V.id) + '/' + t + '">Fix it in ' + esc(tabName(t)) + '</a>' : g.writing ? ' <small class="muted">· Champ works on this in the writing</small>' : '') + '</li>'; }).join('') + '</ul>' : !b.gaps.length ? '<p class="good" style="margin:4px 0">Shows every practice on the scorecard.</p>' : '') + '</div>';
  }
  // 🧠 teach Champ: 👍 / 👎 on this draft (or one part of it), with a reason; it becomes a reward on Champ's learning trajectory and, with a reason, a rule for next time
  var SECNAME = function (k) { return String(k).replace(/_/g, ' ').replace(/^./, function (c) { return c.toUpperCase(); }); };
  function teachBox(kind, N) {
    if (!N || !N.learn || !N.learn.ep) return '';
    var keys = Object.keys(N.sections || {}).filter(function (k) { return typeof N.sections[k] === 'string'; });
    return '<div class="card esg-teach" style="margin-top:12px;padding:12px 14px"><div class="row" style="align-items:center;gap:8px;flex-wrap:wrap"><b>🧠 Teach Champ</b><span class="muted" style="font-size:12.5px">This draft: approach “' + esc(N.learn.v || 'Baseline') + '”, ' + (N.learn.rules || 0) + ' learned lesson' + (N.learn.rules === 1 ? '' : 's') + ' followed, automatic score ' + (N.learn.reward != null ? N.learn.reward : '–') + '/100</span></div>' +
      '<div class="form" style="margin-top:8px"><label>Which part<select id="tPart"><option value="">The whole ' + (kind === 'report' ? 'report' : 'statement') + '</option>' + keys.map(function (k) { return '<option value="' + esc(k) + '">' + esc(SECNAME(k)) + '</option>'; }).join('') + '</select></label>' +
      '<label class="full">What should Champ keep doing, or do differently? <small class="muted">(optional; a reason teaches it a rule)</small><textarea id="tWhy" rows="2" maxlength="400" placeholder="e.g. Too many generic claims in the climate part; name the target year every time"></textarea></label></div>' +
      '<div class="row" style="gap:6px;margin-top:8px"><button class="btn" id="tUp" type="button">👍 Good</button><button class="btn" id="tDown" type="button">👎 Needs work</button></div></div>';
  }
  // 🧮 the neurosymbolic formula for this report: Q = C × (0.6 + 0.4 × I) × G, with its working, the unproven claims and the broken rules
  var NESY = {};
  // 🌱 the company's pathway (from its size) and where it is on the journey: Starter → Committed → Established → Leader
  var STG = [['starter', '🌱', 'Starter'], ['committed', '🌿', 'Committed'], ['established', '🌳', 'Established'], ['leader', '🏆', 'Leader']];
  function journey(stage, size) {
    if (!stage) return '';
    return '<div class="jy" role="img" aria-label="Stage ' + stage.step + ' of 4: ' + esc(stage.name) + '">' + (size ? '<span class="jy-path' + (size.sme ? ' sme' : '') + '" title="' + esc(size.basis || '') + '">' + (size.sme ? '🧭 ' : '🏛 ') + esc(size.label) + ' company · ' + esc(size.pathway) + '</span>' : '') +
      '<span class="jy-steps">' + STG.map(function (x, i) { var on = x[0] === stage.id, done = i < stage.step - 1; return (i ? '<i aria-hidden="true">→</i>' : '') + '<span class="jy-s' + (on ? ' on' : done ? ' done' : '') + '">' + x[1] + ' ' + x[2] + '</span>'; }).join('') + '</span>' +
      (stage.next ? '<small class="muted">' + stage.next.togo + ' points to ' + stage.next.icon + ' ' + esc(stage.next.name) + '</small>' : '<small class="good">The top of the journey</small>') + '</div>';
  }
  function nesyHtml(n, kind) {
    var tabName = function (t) { var nm = ''; GROUPS.forEach(function (g) { g[2].forEach(function (x) { if (x[0] === t) nm = x[1]; }); }); return nm; };
    var tile = function (k, v, label, sub) { return '<div class="nesy-t"><b>' + k + '</b><span>' + v + '</span><small>' + label + '</small>' + (sub ? '<i>' + sub + '</i>' : '') + '</div>'; };
    var broken = (n.gates || []).filter(function (g) { return !g.ok; }), okN = (n.gates || []).length - broken.length;
    return '<div class="row" style="align-items:center;gap:8px;flex-wrap:wrap"><b>🧮 Report formula</b><code class="nesy-f">' + esc(n.formula) + '</code><a href="#help/esg-formula" style="font-size:12.5px">How it works</a><span class="sp"></span><span style="font-size:22px;font-weight:800">' + n.Q + '<small class="muted" style="font-size:12px">/100</small></span></div>' +
      journey(n.stage, n.size) + (n.size && n.size.sme ? '<p class="muted" style="font-size:12.5px;margin:4px 0 0">Scored on the ' + esc(n.size.label.toLowerCase()) + '-company pathway: practices that do not fit this size (board committees, independence, pay links, scenario analysis, external assurance' + (n.size.band === 'micro' ? ', double materiality, Scope 3 by category' : '') + ') are not applicable, and their weight moves to what the company can do. ' + (n.size.signs && n.size.signs.length ? 'From: ' + esc(n.size.signs.join(', ')) + '. ' : '') + '<a href="#esg/' + esc(V.id) + '/org">Change the size band</a></p>' : '') +
      '<p style="margin:6px 0 8px;font-size:13px"><span class="muted">The working:</span> <b>' + esc(n.working) + '</b>' + (n.Q >= (n.target || 85) ? ' <span class="good">✓ at the target of ' + (n.target || 85) + '</span>' : ' · <span class="muted">target ' + (n.target || 85) + '</span>') + '</p>' +
      '<div class="nesy-tiles">' + tile('C', n.C, 'Coverage', 'the 100-point scorecard') + tile('I', n.I == null ? '–' : n.I.toFixed(2), 'Integrity', n.claims ? n.verified + ' of ' + n.claims + ' claims with figures verified' : 'no figures to check yet') + tile('G', (n.G || 1).toFixed(2), 'Gates', okN + ' of ' + (n.gates || []).length + ' rules kept') + '</div>' +
      (n.repaired ? '<p class="muted" style="font-size:12.5px;margin:6px 0 0">When it wrote this ' + (kind === 'report' ? 'report' : 'statement') + ', the AI rewrote ' + n.repaired + ' sentence' + (n.repaired === 1 ? '' : 's') + ' whose figures were not in the data.</p>' : '') +
      (broken.length ? '<p style="margin:10px 0 2px;font-size:13px"><b>Rules broken</b></p><ul style="margin:0 0 4px 18px;padding:0;font-size:13px">' + broken.map(function (g) { return '<li>' + esc(g.rule) + ' <b class="bad">−' + Math.round(g.pen * 100) + '</b>' + (g.tab ? ' <a href="#esg/' + esc(V.id) + '/' + g.tab + '">Fix it in ' + esc(tabName(g.tab)) + '</a>' : '') + '</li>'; }).join('') + '</ul>' : '<p class="good" style="margin:8px 0 0;font-size:13px">✓ Every rule kept.</p>') +
      ((n.flagged || []).length ? '<details style="margin-top:6px"><summary style="cursor:pointer;font-size:13px"><b>Claims the data does not back</b> (' + n.flagged.length + (n.claims - n.verified > n.flagged.length ? ' of ' + (n.claims - n.verified) : '') + '): check the figure or add it to the data</summary><ul style="margin:6px 0 0 18px;padding:0;font-size:12.5px">' +
        n.flagged.map(function (c) { return '<li style="margin:4px 0">“' + esc(c.s) + '” <span class="muted">· not in the data: ' + esc((c.miss || []).join(', ')) + '</span></li>'; }).join('') + '</ul></details>' : '');
  }
  function nesyBox(N, kind) {
    kind = kind || (N && N.kind) || 'report';
    var n = NESY[V.id + ':' + kind] || (N && N.nesy);
    return '<div class="card esg-nesy" id="dNesy" style="margin-top:12px;padding:12px 14px">' + (n ? nesyHtml(n, N.kind) + '<div class="row" style="justify-content:flex-end;margin-top:6px"><button class="btn btn-sm" type="button" id="dNesyRun">Check again</button></div>'
      : '<div class="row" style="align-items:center;gap:8px;flex-wrap:wrap"><b>🧮 Report formula</b><code class="nesy-f">Q = C × (0.6 + 0.4 × I) × G</code><a href="#help/esg-formula" style="font-size:12.5px">How it works</a><span class="sp"></span><button class="btn btn-sm btn-gold" type="button" id="dNesyRun">Work it out</button></div><p class="muted" style="font-size:12.5px;margin:6px 0 0">' + (N ? 'Press Work it out to see this ' + (kind === 'report' ? 'report' : 'statement') + '\'s score with its arithmetic: Coverage of leading practice × the integrity of every figure × the rules.' : 'Not written yet: you can still work out Coverage and the rules from the data now. Integrity (the figures in the text) is checked once Champ has written it.') + '</p>') + '</div>';
  }
  function wireNesy(kind) {
    var b = $('#dNesyRun'); if (!b) return;
    b.onclick = function () { b.disabled = true; b.textContent = 'Working it out…';
      api('esgNesy', { id: V.id, kind: kind }).then(function (r) { NESY[V.id + ':' + kind] = r.nesy; var box = $('#dNesy'); if (box) { box.outerHTML = nesyBox({ kind: kind, nesy: r.nesy }, kind); wireNesy(kind); } }, function (e) { b.disabled = false; b.textContent = 'Check again'; fail(e); }); };
  }
  function wireTeach(kind) {
    var N = V.docs[kind]; if (!N || !N.learn) return;
    var go = function (t) { var part = $('#tPart').value, why = $('#tWhy').value.trim(), text = part && N.sections ? N.sections[part] : '';
      api('esgLearnFeedback', { ep: N.learn.ep, thumb: t, part: part, why: why, text: typeof text === 'string' ? text : '' }).then(function (r) {
        toast(t > 0 ? '👍 Thanks: Champ will do more of this' : '👎 Thanks: Champ will learn from this'); $('#tWhy').value = '';
        if (r.pending) bg({ mode: 'esgLearnStep' }, function (x) { if (x && x.added) toast('🧠 Champ learned ' + x.added + ' new rule' + (x.added === 1 ? '' : 's') + ' from your feedback'); }, function () {}); }).catch(fail); };
    var u = $('#tUp'), d = $('#tDown'); if (u) u.onclick = function () { go(1); }; if (d) d.onclick = function () { go(-1); };
  }
  // 🚦 public release: a report goes to customers, lenders or the public only with nothing left to confirm, no open checks and current text
  // ✅ the review desk: every flagged statement and [to confirm] in one full-screen grid to decide, saved to the text at once
  function reviewBtn(N) { if (!N || !M.esgReview) return ''; var n = (N.checks || []).length + (N.toConfirm || 0); var done = (N.reviewed || []).length;
    return n ? '<div class="row" style="gap:10px;align-items:center;margin:8px 0 4px;flex-wrap:wrap"><button type="button" class="btn btn-gold" id="dReview">✅ Open the review desk (' + n + ' to work through)</button><small class="muted">Keep, fill in, edit, let Champ suggest, or remove each statement. Your decisions go straight into the PDF, Word and Magazine' + (done ? ' · ' + done + ' decided so far' : '') + '.</small></div>' : ''; }
  function releaseBox(N) {
    if (!N) return ''; var c = V.calc || {}, kf = c.kf || {}, as = c.assurance || {}, B = [];
    if (N.toConfirm) B.push(N.toConfirm + ' statement' + (N.toConfirm === 1 ? '' : 's') + ' still marked “to confirm”: fill them in on the review desk (no need to write again)');
    if ((N.checks || []).length) B.push(N.checks.length + ' statement' + (N.checks.length === 1 ? '' : 's') + ' flagged by the checks below');
    if (N.rev != null && N.rev < V.e.rev) B.push('the data changed after the text was written');
    (kf.warnings || []).forEach(function (w) { B.push(w); });
    if (as.level && as.level !== 'None yet' && !/Completed/.test(as.status || '')) B.push('assurance is ' + String(as.status || 'not started').toLowerCase() + ': the report must say it is not yet assured');
    var fixed = (N.fixed || []).length;
    return B.length ? '<div class="esg-gaps" role="status" style="margin:10px 0;border-color:#e9a3a0;background:#fdf0ef"><b>🚦 Not ready for public release.</b> Documents carry DRAFT on every page until these are cleared:<ul style="margin:6px 0 0">' + B.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>' + (fixed ? '<small class="muted">Champ already corrected ' + fixed + ' thing' + (fixed === 1 ? '' : 's') + ' itself (labels, repeated sentences, part letters).</small>' : '') + (N.cites && (N.cites.fixed || (N.cites.unknown || []).length) ? '<br><small class="muted">📚 Citations checked against Champ\'s verified library' + (N.cites.fixed ? ': ' + N.cites.fixed + ' corrected (' + esc((N.cites.why || []).join('; ')) + ')' : '') + ((N.cites.unknown || []).length ? '; not in the library yet, for the Standards checker to confirm: ' + esc(N.cites.unknown.join(', ')) : '') + '.</small>' : '') + (N.carried ? '<br><small class="muted">🔁 ' + N.carried + ' of your earlier review decisions were applied again to this version, so they are not asked twice.</small>' : '') + '</div>'
      : '<div class="esg-chk ok" role="status">🚦 <b>Ready for public release:</b> nothing left to confirm, no open checks, and the text matches the current data.' + (N.carried ? ' <small class="muted">(' + N.carried + ' earlier review decisions applied again)</small>' : '') + '</div>';
  }
  // 🔗 where a flagged statement is fixed: the tab by the part of the report it comes from, the field by the words it is about
  var FIXTAB = [[/contact|about_report|boundary|organisation|profile|basis_of/, 'org'], [/material/, 'material'], [/achiev|year_in_review|highlight/, 'achieve'],
    [/scope_?3|value_chain|supplier_emis/, 'scope3'], [/ghg|emission|scope|inventory|methodolog|carbon_footprint|intensity/, 'carbon'], [/energy|water|waste|biodivers|resource|circular|pollut/, 'resources'],
    [/climate|transition|scenario|target|net_?zero|resilien|physical|roadmap/, 'climate'], [/avoid/, 'avoid'], [/credit|offset/, 'credits'], [/pric|cbam|tax/, 'pricing'],
    [/safety|workforce|people|employ|divers|training|wellbeing|health|talent|labour_practice/, 'workforce'], [/right|slavery|child|indigen|labour/, 'rights'], [/community|supplier|procure|customer|product/, 'community'],
    [/board|governance|committee|director|remuner|oversight|leadership/, 'board'], [/ethic|corrupt|whistle|risk|complian|privacy|cyber|data_|tax_|lobby|conduct/, 'ethics'], [/certif|iso|assurance|standard/, 'certs']];
  function whereFix(x) {
    var key = String(x.key || '').toLowerCase(), tab = null; FIXTAB.some(function (r) { if (r[0].test(key)) { tab = r[1]; return true; } return false; });
    if (!tab && x.key === 'contact') tab = 'org'; if (!tab) return null;
    var name = ''; GROUPS.forEach(function (g) { g[2].forEach(function (t) { if (t[0] === tab) name = t[1]; }); });
    var sec = (SC.sections || []).filter(function (z) { return z.id === tab; })[0], best = null;
    if (sec) { var STOP = /^(about|report|reporting|number|details|year|this|that|with|from|their|which|confirm|data)$/, ws = function (t) { return (String(t).toLowerCase().match(/[a-z]{4,}/g) || []).filter(function (w) { return !STOP.test(w); }); };
      var qw = ws(String(x.quote || '').replace(/\[to confirm:?/i, '')), kw = ws(key.replace(/_/g, ' '));   // the words of what is missing count twice those of the part's name
      sec.fields.forEach(function (f) { var lw = String(f[1]).toLowerCase(), hit = function (w) { return lw.indexOf(w.slice(0, 6)) >= 0; }, sc = 2 * qw.filter(hit).length + kw.filter(hit).length; if (sc && (!best || sc > best.sc)) best = { sc: sc, f: tab + '.' + f[0], label: f[1] }; }); }
    return { tab: tab, name: name, f: best && best.f, label: best && best.label };
  }
  // 🔎 the sources check: statements the data does not back, to fix or confirm before publishing
  function checksBox(N) {
    if (!N || !N.checks) return '';
    if (!N.checks.length) return '<div class="esg-chk ok" role="status">🔎 Sources check: every statement checked is backed by your data' + (N.checkedBy ? ' (' + esc(N.checkedBy) + ')' : '') + '.</div>';
    var nm = function (k) { return k.replace(/_/g, ' ').replace(/^./, function (c) { return c.toUpperCase(); }); }, gaps = N.checks.filter(function (x) { return x.by === 'gap'; }).length;
    return '<details class="esg-chk" open><summary>🔎 <b>' + N.checks.length + ' statement' + (N.checks.length === 1 ? '' : 's') + ' to check before you publish</b>' + (gaps ? ' · ' + gaps + ' marked [to confirm]' : '') + '</summary>' +
      '<p class="muted" style="font-size:12.5px;margin:6px 0">These sentences say something your data does not show. Settle each one on the review desk (keep, fill in, edit or remove): your decisions go straight into the documents and carry into any later version, so there is no need to write again.</p><ol>' +
      N.checks.map(function (x) { var w = whereFix(x);
        return '<li><span class="pill' + (x.by === 'gap' ? ' t-amber' : x.by === 'rule' ? ' t-red' : '') + '">' + esc(nm(x.key)) + '</span> “' + esc(x.quote) + '”<small class="muted">' + esc(x.why) + '</small>' +
          (w ? '<a class="esg-fixln" href="#esg/' + esc(V.id) + '/' + w.tab + (w.f ? '?f=' + encodeURIComponent(w.f) : '') + '">→ Fix it in ' + esc(w.name) + (w.label ? ' › ' + esc(w.label) : '') + '</a>' : '') + '</li>'; }).join('') + '</ol></details>';
  }
  var STATEMENT_TOC = ['Message from leadership', 'About this statement', 'Governance and strategy', 'Material topics', 'Contribution to the UN SDGs', 'Environment and climate', 'Social', 'Governance performance', 'Avoided emissions', 'Targets and outlook', 'Content index'];
  var REPORT_TOC = ['Part 1 Introduction and strategy: message from the CEO, about this report, our organisation, strategy, the 17 UN SDGs, stakeholders, materiality', 'Part 2 Governance: structure and oversight, ethics and integrity, risk management, cyber, privacy and tax',
    'Part 3 Climate: governance and strategy, risks and opportunities, scenarios and resilience, metrics, targets and transition plan', 'Part 4 Environment: GHG emissions, energy, water and waste, biodiversity and compliance, avoided emissions, carbon pricing, CBAM and carbon credits',
    'Part 5 Social: our people, health and safety, diversity and inclusion, human rights and Indigenous peoples, communities, suppliers and customers', 'Part 6 Performance and roadmap: governance performance, ESG scorecard, targets and roadmap, reporting standards, data quality and assurance',
    'Appendices: performance data, content index, glossary, forward-looking statements, approval'];
  function writeDoc(kind) {
    var id = V.id, ent = V.e, key = id + ':' + kind, lang = $('#dLang').value;
    V.ai[key] = true; body();
    var stop = function (e) { V.ai[key] = false; if (V.e === ent && V.tab === kind) body(); if (!e.shown) fail(e); };
    flush().then(function () { bg({ mode: 'esgDoc', esg: id, kind: kind, lang: lang }, function (r) { V.ai[key] = false; DOCS[id] = DOCS[id] || {}; DOCS[id][kind] = r;
      mergeMeta(ent).catch(function () {}).then(function () { DOCS[id][kind] = r; if (V.e === ent) { V.docs = DOCS[id]; if (V.tab === kind) body(); } toast((kind === 'report' ? 'ESG report' : 'Statement') + ' narrative written (' + nf(r.tokens) + ' tokens). Download the PDF or Word.'); }); }, stop); }, stop);
  }
  /* ---------- 📊 charts for both documents: studio charts (bar, donut) and drawn pictures (lines, matrix, radar) in the document's colours ---------- */
  var TREND = {};   // org key → the vault's year-on-year analysis (fetched when a document is made)
  var orgKey = function (n) { return String(n || '').toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60); };
  function themeOf() { return ((M.studio && M.studio.themes && M.studio.themes()) || []).filter(function (t) { return t.id === THEME; })[0] || { ink: '#0C3A2C', accent: '#4CA860', light: '#A8DC7C', second: '#2563EB', paper: '#F0F7F1' }; }
  var bar = function (title, L, unit, maxH) { L = L.filter(function (x) { return x[1] != null && x[1] !== 0; }); return L.length ? { t: 'chart', kind: 'bar', title: title, data: { items: L.map(function (x) { return { l: x[0], v: Math.max(0, x[1]), t: nf(x[1], x[1] < 10 ? 1 : 0) + (unit || '') }; }) }, maxH: maxH || 50 } : null; };
  var donut = function (title, L, center, label, maxH) { L = L.filter(function (x) { return x[1] > 0; }); return L.length > 1 ? { t: 'chart', kind: 'donut', title: title, data: { items: L.map(function (x) { return { l: x[0], v: x[1], t: nf(x[1], x[1] < 10 ? 1 : 0) }; }), center: center, centerLabel: label }, maxH: maxH || 58 } : null; };
  // 🌐 the document's language for the charts drawn as pictures: their words are translated as they are drawn (asked for once, before the document is built)
  var DL = 'en', WANT = null, DONE = {};
  function TRL(t) { t = String(t == null ? '' : t); var I = window.ChampI18n; if (DL === 'en' || !I || !/\p{L}/u.test(t) || DONE[t] || /…$/.test(t)) return t;
    var v = I.cached(t.trim(), DL); if (v == null) { if (WANT) WANT[t.trim()] = 1; return t; } DONE[v] = 1; return v; }
  function canvas(w, h) { var cv = document.createElement('canvas'); cv.width = w; cv.height = h; var g = cv.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, w, h);
    if (DL !== 'en') { var ft = g.fillText.bind(g), mt = g.measureText.bind(g); g.fillText = function (t, x, y, mw) { return mw == null ? ft(TRL(t), x, y) : ft(TRL(t), x, y, mw); }; g.measureText = function (t) { return mt(TRL(t)); }; }
    return { cv: cv, g: g }; }
  var font = function (g, px, wt) { g.font = (wt || 500) + ' ' + px + 'px Poppins, Arial, sans-serif'; };
  // a line chart with labelled points; series: [{ name, pts: [[label, value]], color, dash }]
  function lineImg(title, series, opts) {
    opts = opts || {}; var T0 = themeOf(), W = 1600, H = 620, l = 110, r = 60, t = 50, b = 80, C = canvas(W, H), g = C.g, labels = [];
    series.forEach(function (s0) { s0.pts.forEach(function (p) { if (labels.indexOf(p[0]) < 0) labels.push(p[0]); }); });
    var vals = []; series.forEach(function (s0) { s0.pts.forEach(function (p) { if (p[1] != null) vals.push(p[1]); }); }); if (opts.ref != null) vals.push(opts.ref); if (!vals.length || labels.length < 2) return null;
    var lo = opts.zero ? 0 : Math.min.apply(null, vals), hi = Math.max.apply(null, vals), pad = (hi - lo) * 0.12 || 5; lo = opts.zero ? 0 : lo - pad; hi += pad;
    var x = function (i) { return l + i * (W - l - r) / (labels.length - 1); }, y = function (v) { return t + (hi - v) / (hi - lo) * (H - t - b); };
    font(g, 22); g.fillStyle = '#64748B'; g.strokeStyle = '#E2E8F0'; g.lineWidth = 2;
    for (var k = 0; k <= 4; k++) { var v = lo + (hi - lo) * k / 4; g.beginPath(); g.moveTo(l, y(v)); g.lineTo(W - r, y(v)); g.stroke(); g.textAlign = 'right'; g.fillText(nf(v, hi < 20 ? 1 : 0), l - 14, y(v) + 7); }
    g.textAlign = 'center'; labels.forEach(function (lb, i) { g.fillText(lb, x(i), H - 30); });
    if (opts.ref != null) { g.setLineDash([12, 10]); g.strokeStyle = '#94A3B8'; g.beginPath(); g.moveTo(l, y(opts.ref)); g.lineTo(W - r, y(opts.ref)); g.stroke(); g.setLineDash([]); }
    series.forEach(function (s0, si) { var col = s0.color || [T0.accent, T0.second, T0.ink][si % 3]; g.strokeStyle = col; g.lineWidth = 6; if (s0.dash) g.setLineDash([16, 12]); g.beginPath(); var first = true;
      s0.pts.forEach(function (p) { if (p[1] == null) return; var i = labels.indexOf(p[0]); if (first) g.moveTo(x(i), y(p[1])); else g.lineTo(x(i), y(p[1])); first = false; }); g.stroke(); g.setLineDash([]);
      if (!s0.dash) s0.pts.forEach(function (p) { if (p[1] == null) return; var i = labels.indexOf(p[0]); g.fillStyle = '#fff'; g.beginPath(); g.arc(x(i), y(p[1]), 12, 0, 7); g.fill(); g.fillStyle = col; g.beginPath(); g.arc(x(i), y(p[1]), 8, 0, 7); g.fill(); font(g, 24, 700); g.fillStyle = T0.ink; g.fillText(nf(p[1], p[1] < 20 ? 1 : 0), x(i), y(p[1]) - 24); }); });
    if (series.length > 1) { font(g, 22, 600); var lx = l; series.forEach(function (s0, si) { var col = s0.color || [T0.accent, T0.second, T0.ink][si % 3]; g.fillStyle = col; g.fillRect(lx, 12, 30, 8); g.fillStyle = '#334155'; g.textAlign = 'left'; g.fillText(s0.name, lx + 40, 22); lx += 60 + g.measureText(s0.name).width + 30; }); }
    return { t: 'image', title: title, url: C.cv.toDataURL('image/jpeg', 0.92), iw: W, ih: H };
  }
  // the double materiality matrix, as a picture
  function matrixImg(X) {
    if (X.mat.length < 2) return null; var T0 = themeOf(), W = 1400, H = 900, l = 120, r = 380, t = 40, b = 100, C = canvas(W, H), g = C.g, PC = { E: T0.accent, S: T0.second, G: '#D9822B' };
    var x = function (v) { return l + (v + 0.5) / 5 * (W - l - r); }, y = function (v) { return t + (4.5 - v) / 5 * (H - t - b); };   // 0 = not rated, kept inside the plot
    g.fillStyle = T0.paper; g.fillRect(x(2.5), y(4.5), x(4.5) - x(2.5), y(2.5) - y(4.5)); g.strokeStyle = '#94A3B8'; g.lineWidth = 3; g.beginPath(); g.moveTo(l, t); g.lineTo(l, H - b); g.lineTo(W - r, H - b); g.stroke();
    font(g, 24, 600); g.fillStyle = '#475569'; g.textAlign = 'center'; g.fillText('Financial materiality →', (l + W - r) / 2, H - 30); g.save(); g.translate(40, (t + H - b) / 2); g.rotate(-Math.PI / 2); g.fillText('Impact materiality →', 0, 0); g.restore();
    font(g, 20); ['Not rated', 'Low', 'Medium', 'High', 'Very high'].forEach(function (lb, i) { g.fillStyle = i ? '#475569' : '#94A3B8'; g.fillText(lb, x(i), H - b + 34); g.textAlign = 'right'; g.fillText(lb, l - 12, y(i) + 7); g.textAlign = 'center'; }); g.fillStyle = '#475569';
    var pos = {}; X.mat.forEach(function (m, i) { var k = m.m.fin + 'x' + m.m.imp, n = pos[k] = (pos[k] || 0) + 1, px = x(m.m.fin) + ((n - 1) % 3) * 34 - 34, py = y(m.m.imp) + Math.floor((n - 1) / 3) * 34 - 10;
      g.fillStyle = PC[m.tp[2]] || '#64748B'; g.beginPath(); g.arc(px, py, 15, 0, 7); g.fill(); font(g, 16, 700); g.fillStyle = '#fff'; g.fillText(String(i + 1), px, py + 6); });
    font(g, 19); g.textAlign = 'left'; X.mat.slice(0, 26).forEach(function (m, i) { var yy = t + 10 + i * 31; g.fillStyle = PC[m.tp[2]] || '#64748B'; g.beginPath(); g.arc(W - r + 40, yy, 11, 0, 7); g.fill(); g.fillStyle = '#fff'; font(g, 13, 700); g.textAlign = 'center'; g.fillText(String(i + 1), W - r + 40, yy + 5); g.textAlign = 'left'; font(g, 19); g.fillStyle = '#334155'; var lb0 = TRL(m.tp[1]), lb = lb0; while (g.measureText(lb).width > r - 70 && lb.length > 4) lb = lb.slice(0, -2); g.fillText(lb + (lb !== lb0 ? '…' : ''), W - r + 60, yy + 7); });
    return { t: 'image', title: 'Double materiality matrix', url: C.cv.toDataURL('image/jpeg', 0.92), iw: W, ih: H };
  }
  // the governance maturity radar, as a picture
  function radarImg(R) {
    if (!R || !R.length) return null; var T0 = themeOf(), W = 1200, H = 760, cx = 600, cy = 390, rr = 290, C = canvas(W, H), g = C.g, n = R.length, pt = function (i, v) { var a = -Math.PI / 2 + i * 2 * Math.PI / n; return [cx + Math.cos(a) * rr * v / 100, cy + Math.sin(a) * rr * v / 100]; };
    g.strokeStyle = '#E2E8F0'; g.lineWidth = 2; [25, 50, 75, 100].forEach(function (v) { g.beginPath(); R.forEach(function (x0, i) { var p = pt(i, v); if (i) g.lineTo(p[0], p[1]); else g.moveTo(p[0], p[1]); }); g.closePath(); g.stroke(); });
    R.forEach(function (x0, i) { var p = pt(i, 100), q = pt(i, 118); g.beginPath(); g.moveTo(cx, cy); g.lineTo(p[0], p[1]); g.stroke(); font(g, 24, 600); g.fillStyle = '#334155'; g.textAlign = Math.abs(q[0] - cx) < 20 ? 'center' : q[0] > cx ? 'left' : 'right'; g.fillText(x0[0] + ' ' + x0[1], q[0], q[1] + 8); });
    g.globalAlpha = 0.25; g.fillStyle = T0.accent; g.beginPath(); R.forEach(function (x0, i) { var p = pt(i, x0[1]); if (i) g.lineTo(p[0], p[1]); else g.moveTo(p[0], p[1]); }); g.closePath(); g.fill(); g.globalAlpha = 1; g.strokeStyle = T0.ink; g.lineWidth = 5; g.stroke();
    return { t: 'image', title: 'Governance maturity (out of 100)', url: C.cv.toDataURL('image/jpeg', 0.92), iw: W, ih: H };
  }
  // a year-on-year chapter from the Sustainability vault (when the organisation has two or more years)
  function trendBlocks(A, short) {
    if (!A || !A.rows || A.rows.length < 2) return null;
    var full = A.index.filter(function (x) { return x.value != null; }), T = A.target, tr = T.track.filter(function (x) { return !x.partial; }), last = full[full.length - 1];
    var B = [{ t: 'stats', items: [{ v: last ? nf(last.value, 1) : '–', l: 'ESG Progress Index (' + (last ? last.label : '') + ', base ' + A.base + ' = 100)' }, { v: last && last.yoy != null ? (last.yoy >= 0 ? '+' : '') + last.yoy + '%' : '–', l: 'on the year before' }, { v: tr.length ? nf(tr[tr.length - 1].actual) : '–', l: 'tCO2e, Scope ' + T.scope }, { v: T.needPct != null ? '−' + T.needPct + '%' : '–', l: 'yearly cut needed for the target' }] },
      full.length > 1 ? lineImg('GKH ESG Progress Index (base ' + A.base + ' = 100)', [{ name: 'Index', pts: full.map(function (x) { return [x.label, x.value]; }) }], { ref: 100 }) : null,
      lineImg('Emissions against the target path (tCO2e, Scope ' + T.scope + ')', [{ name: 'Actual', pts: tr.map(function (x) { return [x.label, x.actual]; }) }, { name: 'Target path', pts: tr.map(function (x) { return [x.label, x.path]; }), dash: true }].filter(function (s0) { return s0.pts.some(function (p) { return p[1] != null; }); }), { zero: true })];
    if (!short) B.push(lineImg('Renewable electricity share (%)', [{ name: 'Renewable share (%)', pts: A.rows.filter(function (r) { return !r.partial; }).map(function (r) { return [r.label, r.m.renew]; }) }]), lineImg('Scope 1, 2 and 3 by year (tCO2e)', [{ name: 'Scope 1', pts: A.rows.filter(function (r) { return !r.partial; }).map(function (r) { return [r.label, r.m.s1]; }) }, { name: 'Scope 2', pts: A.rows.filter(function (r) { return !r.partial; }).map(function (r) { return [r.label, r.m.s2]; }) }, { name: 'Scope 3', pts: A.rows.filter(function (r) { return !r.partial; }).map(function (r) { return [r.label, r.m.s3]; }) }], { zero: true }),
      { t: 'table', title: 'Year by year', head: ['Year', 'Scope 1', 'Scope 2', 'Scope 3', 'Total tCO2e', 'Renewable', 'LTIFR', 'Index', 'Target'], rows: A.rows.map(function (r, i) { var x = A.index[i] || {}, t2 = T.track[i] || {}; return [{ t: r.label + (r.partial ? ' (so far)' : ''), b: true }, { t: nf(r.m.s1), right: true }, { t: nf(r.m.s2), right: true }, { t: nf(r.m.s3), right: true }, { t: nf(r.m.total), right: true }, r.m.renew != null ? nf(r.m.renew, 1) + '%' : '–', nf(r.m.ltifr, 2), { t: x.value != null ? nf(x.value, 1) : '–', right: true }, { t: t2.status || '–', rag: t2.status === 'On track' ? 'G' : t2.status === 'Close' ? 'A' : t2.status ? 'R' : undefined, center: true }]; }), widths: [0.9, 0.8, 0.8, 0.8, 0.9, 0.8, 0.6, 0.6, 0.9], size: 7.4,
        note: A.method + '. Base year = 100; ten measures weighted (emissions intensity 30%, Scope 3 10%, renewables 10%, energy, water and waste 5% each, LTIFR 10%, women in management 7.5%, training 7.5%, governance 10%).' });
    return B.filter(Boolean);
  }
  // 🔤 Acronyms and abbreviations: every one the finished text uses, as an appendix of both documents (kept when a report is shortened,
  //    translated with the rest). Meanings come from this checked list, or from the text itself where it spells one out, e.g.
  //    "Malaysian Code on Corporate Governance (MCCG)"; an acronym with neither is left out rather than guessed.
  var ACRO = { AASB: 'Australian Accounting Standards Board', ACE: 'ACE Market of Bursa Malaysia (Access, Certainty, Efficiency)', AI: 'Artificial intelligence', ASX: 'Australian Securities Exchange', ASIC: 'Australian Securities and Investments Commission',
    AUD: 'Australian dollar', BRSR: 'Business Responsibility and Sustainability Reporting (India)', CBAM: 'Carbon Border Adjustment Mechanism', CDP: 'CDP, the global environmental disclosure system (formerly the Carbon Disclosure Project)', CEO: 'Chief Executive Officer', CFO: 'Chief Financial Officer',
    CO2: 'Carbon dioxide', CO2e: 'Carbon dioxide equivalent', COP: 'Conference of the Parties (UN climate conference)', CSDS: 'China Sustainability Disclosure Standards', CSO: 'Chief Sustainability Officer', CSR: 'Corporate social responsibility', CSRD: 'Corporate Sustainability Reporting Directive (EU)',
    DEI: 'Diversity, equity and inclusion', DMA: 'Double materiality assessment', EFRAG: 'European Financial Reporting Advisory Group', EPD: 'Environmental Product Declaration', ESG: 'Environmental, social and governance', ESRS: 'European Sustainability Reporting Standards',
    EU: 'European Union', EUDR: 'EU Deforestation Regulation', FY: 'Financial year', GDPR: 'General Data Protection Regulation (EU)', GHG: 'Greenhouse gas', GHGP: 'Greenhouse Gas Protocol', GJ: 'Gigajoule', GRI: 'Global Reporting Initiative', GWh: 'Gigawatt hour', GWP: 'Global warming potential',
    HKEX: 'Hong Kong Exchanges and Clearing', HSE: 'Health, safety and environment', IEC: 'International Electrotechnical Commission', IFC: 'International Finance Corporation', IFRS: 'IFRS Foundation standards (International Financial Reporting Standards)', IPCC: 'Intergovernmental Panel on Climate Change',
    IRO: 'Impacts, risks and opportunities', ISAE: 'International Standard on Assurance Engagements', ISO: 'International Organization for Standardization', ISSA: 'International Standard on Sustainability Assurance', ISSB: 'International Sustainability Standards Board', IT: 'Information technology',
    KPI: 'Key performance indicator', kWh: 'Kilowatt hour', LPG: 'Liquefied petroleum gas', LTIFR: 'Lost time injury frequency rate', MCCG: 'Malaysian Code on Corporate Governance', MSCI: 'MSCI, the index and ratings provider', MWh: 'Megawatt hour', MYR: 'Malaysian ringgit',
    NDC: 'Nationally determined contribution (Paris Agreement)', NGER: 'National Greenhouse and Energy Reporting (Australia)', NGO: 'Non-governmental organisation', NSRF: 'National Sustainability Reporting Framework (Malaysia)', NZ: 'New Zealand', OHS: 'Occupational health and safety',
    PCAF: 'Partnership for Carbon Accounting Financials', PDPA: 'Personal Data Protection Act', PMI: 'Project Management Institute', PMIS: 'Project management information system', PPA: 'Power purchase agreement', PPE: 'Personal protective equipment', RE100: 'RE100, the global initiative of businesses committed to 100% renewable electricity',
    REC: 'Renewable energy certificate', RM: 'Ringgit Malaysia', SASB: 'Sustainability Accounting Standards Board', SBTi: 'Science Based Targets initiative', SC: 'Securities Commission Malaysia', SDG: 'Sustainable Development Goal (United Nations)', SDGs: 'Sustainable Development Goals (United Nations)',
    SEC: 'Securities and Exchange Commission (US)', SFDR: 'Sustainable Finance Disclosure Regulation (EU)', SGX: 'Singapore Exchange', SME: 'Small and medium-sized enterprise', TCFD: 'Task Force on Climate-related Financial Disclosures', tCO2e: 'Tonnes of carbon dioxide equivalent',
    TNFD: 'Taskforce on Nature-related Financial Disclosures', TPT: 'Transition Plan Taskforce', TRIFR: 'Total recordable injury frequency rate', UK: 'United Kingdom', UN: 'United Nations', UNGC: 'United Nations Global Compact', UNGP: 'UN Guiding Principles on Business and Human Rights', US: 'United States',
    USD: 'US dollar', VSME: 'Voluntary Sustainability Reporting Standard for SMEs (EU)', WBCSD: 'World Business Council for Sustainable Development', WHS: 'Work health and safety', WRI: 'World Resources Institute' };
  function acronyms(D) {
    if (!D || !D.chapters || D.chapters.some(function (c) { return /^Appendix: acronyms/i.test(c.title || ''); })) return D;
    var text = [], walk = function (v, k) { if (typeof v === 'string') { if (!/^(data:|https?:|blob:)/.test(v) && k !== 'url' && k !== 'img') text.push(v); } else if (Array.isArray(v)) v.forEach(function (x) { walk(x); }); else if (v && typeof v === 'object') Object.keys(v).forEach(function (kk) { walk(v[kk], kk); }); };
    walk(D.chapters); var all = text.join('\n'), found = {}, defined = {};
    // spelled out in the text: "Words Of The Name (ABC)", where the name's capitals begin with the acronym's letters
    all.replace(/((?:[A-Z][\w'’\-]*\s+(?:(?:of|on|for|and|the|in|to|de)\s+)*){1,10})\(([A-Z][A-Za-z0-9&]{1,9})\)/g, function (m, name, ab) { var caps = name.trim().split(/\s+/).filter(function (w) { return /^[A-Z]/.test(w); }).map(function (w) { return w[0]; }).join('');
      if (!defined[ab] && caps.length >= 2 && caps.indexOf(ab.replace(/[^A-Z]/g, '').slice(0, 2)) >= 0) defined[ab] = name.trim().replace(/\s+(of|on|for|and|the|in|to)$/i, ''); return m; });
    (all.match(/\b(?:tCO2e|CO2e|CO2|kWh|MWh|GWh|SBTi|RE100|SDGs|[A-Z]{2,6})\b/g) || []).forEach(function (t) { if (ACRO[t] || defined[t]) found[t] = ACRO[t] || defined[t]; });
    var rows = Object.keys(found).sort(function (a, b) { return a.toLowerCase().localeCompare(b.toLowerCase()); }).map(function (k) { return [{ t: k, b: true }, found[k]]; });
    if (rows.length < 3) return D;
    var no = D.chapters.reduce(function (m, c) { return Math.max(m, +c.no || 0); }, 0) + 1;
    D.chapters.push({ no: no, title: 'Appendix: acronyms and abbreviations', kicker: 'Appendix', blocks: [{ t: 'table', head: ['Acronym', 'Meaning'], rows: rows, widths: [1.2, 4] }] });
    return D;
  }
  // 🌡️ the scenarios as entries in the report: which were used, the key assumptions, and the yearly financial effect of each
  function scenBlocks(full) { var A = (V.calc || {}).scen, AU = (V.calc || {}).asrs; if (!A || (AU && AU.noMaterial && AU.noMaterial.statement)) return [];
    var cur = A.base.currency || '', Y = A.list[0].years.map(function (y) { return y.y; }), out = [];
    out.push({ t: 'table', title: 'Scenarios used', head: ['Scenario', 'Family', 'Warming by 2100', 'Source'], rows: A.list.map(function (s) { return [{ t: s.name, b: true }, String(s.family).replace(/ \(.*\)$/, ''), s.temp == null ? '' : 'About ' + s.temp + '°C', s.source || '']; }), widths: [2.4, 1.4, 1, 2.4] });
    if (full) out.push({ t: 'table', title: 'Key assumptions', head: ['Scenario', 'Year', 'Carbon price ($/t)', 'Electricity', 'Gas and fuel', 'Physical loss (% revenue)', 'Asset damage (% a year)', 'Demand'],
      rows: [].concat.apply([], A.list.map(function (s) { return s.years.map(function (y, i) { var a = y.a || {}, pc = function (v) { return v == null ? '' : (v > 0 ? '+' : '') + v + '%'; }; return [i ? '' : { t: s.name, b: true }, String(y.y), a.carbon == null ? '' : String(a.carbon), pc(a.elec), pc(a.fuel), a.phys == null ? '' : a.phys + '%', a.asset == null ? '' : a.asset + '%', pc(a.demand)]; }); })), widths: [2, 0.6, 0.9, 0.9, 0.9, 1, 1, 0.8] });
    out.push({ t: 'table', title: 'Financial effect by scenario (' + cur + ' million a year, before tax)', head: full ? ['Scenario', 'Year', 'Carbon cost', 'Energy cost', 'Physical', 'Demand', 'Total', '% of revenue'] : ['Scenario'].concat(Y.map(String)).concat(['Rating']),
      rows: full ? [].concat.apply([], A.list.map(function (s) { return s.years.map(function (y, i) { return [i ? '' : { t: s.name, b: true }, String(y.y), money(y.carbon), money(y.energy), money(y.physical), money(y.demand), { t: money(y.total), b: true }, y.pct == null ? '' : y.pct + '%']; }); }))
        : A.list.map(function (s) { return [{ t: s.name, b: true }].concat(s.years.map(function (y) { return money(y.total) + (y.pct == null ? '' : ' (' + y.pct + '%)'); })).concat([s.rating]); }),
      widths: full ? [2, 0.6, 0.9, 0.9, 0.9, 0.9, 0.9, 0.9] : [2.2].concat(Y.map(function () { return 1; })).concat([1.3]), note: A.method + (A.assumed ? ' The assumptions are starting points for each scenario family.' : '') });
    var pre = ({ AUD: 'A$', NZD: 'NZ$', MYR: 'RM', SGD: 'S$', USD: 'US$', EUR: '€', GBP: '£' })[cur] || (cur ? cur + ' ' : '$'), short = function (s) { return String(s.name).replace(/ \(.*\)$/, ''); }, m1 = function (v) { return pre + (Math.abs(v) >= 10 ? Math.round(v) : (Math.round(v * 10) / 10)) + 'm'; };
    // 📊 what each scenario costs, by year and by cause; then what the transition plan saves on carbon (only when the plan changes the path)
    out.push({ t: 'chart', kind: 'stack', title: 'Financial effect by scenario and year (' + cur + ' million a year, before tax)', maxH: 70,
      data: { pre: pre, parts: [{ l: 'Carbon cost' }, { l: 'Energy cost' }, { l: 'Physical damage' }, { l: 'Demand' }], groups: A.list.map(function (s) { return { l: short(s), bars: s.years.map(function (y) { return { l: String(y.y), v: [y.carbon, y.energy, y.physical, y.demand], t: m1(y.total), t2: y.pct == null ? '' : y.pct + '% of revenue' }; }) }; }) } });
    var planned = A.list.some(function (s) { return s.years.some(function (y) { return y.planned && Math.abs(y.carbonNoPlan - y.carbon) > 0.005; }); });
    if (full && planned) out.push({ t: 'chart', kind: 'lines', title: 'Carbon cost with the transition plan (solid) and without it (dashed), ' + cur + ' million a year', maxH: 65,
      data: { pre: pre, x: Y, series: [].concat.apply([], A.list.map(function (s, k) { return [{ l: short(s) + ': with the plan', v: s.years.map(function (y) { return y.carbon; }), c: k }, { l: short(s) + ': without it', v: s.years.map(function (y) { return y.carbonNoPlan; }), c: k, dash: true }]; })) } });
    out.push({ t: 'p', text: A.conclusion + ' ' + A.planNote });
    return out; }
  // 🌡️ picking a scenario fills its warming; ✨ the AI drafts climate risks and opportunities to choose from
  function climWire(b) {
    b.querySelectorAll('[data-scenpick]').forEach(function (x) { x.addEventListener('change', function () { var o = x.options[x.selectedIndex], t = o && o.getAttribute('data-t'), tk = x.getAttribute('data-scenpick'); if (t == null) return;
      V.e.climate = V.e.climate || {}; V.e.climate[tk] = +t; var inp = b.querySelector('#ef-climate-' + tk); if (inp) inp.value = t; if (!V.e.climate.scenario) { V.e.climate.scenario = 'Yes'; var sc = b.querySelector('#ef-climate-scenario'); if (sc) sc.value = 'Yes'; } touch('climate'); }); });
    b.querySelectorAll('[data-climro]').forEach(function (x) { x.onclick = function (ev) { ev.preventDefault(); var id = V.id; V.climro = id; x.disabled = true; x.textContent = '✨ Writing…';
      flush().then(function () { bg({ mode: 'esgClimRO', esg: id }, function (r) { V.climro = null; if (V.id !== id) return; climPick(r); draw(); }, function (err) { V.climro = null; draw(); fail(err); }); }); }; }); }
  function climPick(r) { var row = function (kind, x, i) { return '<label style="display:flex;gap:8px;align-items:flex-start;margin:4px 0;font-size:13px"><input type="checkbox" checked data-pick="' + kind + '.' + i + '" style="width:auto;margin-top:3px"><span><b>' + esc(x.line) + '</b><br><small class="muted">' + esc(x.why || '') + '</small></span></label>'; };
    M.modal('<h2>✨ Climate risks and opportunities</h2><p class="muted" style="margin:4px 0 10px">Drafted by Champ from your industry, sites and figures. Untick any that do not fit, then add them to your lists or replace them.</p>' +
      '<h4 style="margin:8px 0 4px">Risks</h4>' + r.risks.map(function (x, i) { return row('r', x, i); }).join('') + (r.opps.length ? '<h4 style="margin:12px 0 4px">Opportunities</h4>' + r.opps.map(function (x, i) { return row('o', x, i); }).join('') : '') +
      '<div class="row" style="gap:6px;margin-top:14px"><button class="btn btn-gold" type="button" data-roput="replace">Replace my lists</button><button class="btn" type="button" data-roput="add">Add to my lists</button><button class="btn" type="button" data-close>Cancel</button></div>');
    document.querySelectorAll('#modal [data-roput]').forEach(function (btn) { btn.onclick = function () { var mode = btn.getAttribute('data-roput'), got = { r: [], o: [] };
      document.querySelectorAll('#modal [data-pick]').forEach(function (c) { if (!c.checked) return; var p = c.getAttribute('data-pick').split('.'); got[p[0]].push((p[0] === 'r' ? r.risks : r.opps)[+p[1]].line); });
      var cl = V.e.climate = V.e.climate || {}, join = function (old, add) { if (mode === 'replace') return add.join('\n'); var have = String(old || '').split('\n').filter(Boolean); add.forEach(function (l) { if (have.indexOf(l) < 0) have.push(l); }); return have.join('\n'); };
      if (got.r.length || mode === 'replace') cl.risks = join(cl.risks, got.r); if (got.o.length || mode === 'replace') cl.opps = join(cl.opps, got.o);
      touch('climate'); M.closeModal(); draw(); toast('✨ ' + got.r.length + ' risks and ' + got.o.length + ' opportunities ' + (mode === 'replace' ? 'in place' : 'added')); }; }); }
  M.esgClimPick = climPick;
  // 🔌 partner API access for this client: a named partner's application reads this organisation's data, evidence and reports, signing every call with its own key
  function apiWire(b) { var box = b.querySelector('#esgApi'); if (!box) return; var org = (V.e.org || {}).name || '';
    var dmy2 = function (t) { return t ? new Date(t).toLocaleDateString('en-AU', { day: 'numeric', month: 'short', year: 'numeric' }) : ''; };
    var paint = function () { api('apiGrantList', { orgName: org }).then(function (d) { var G = d.grants || [], live = G.filter(function (g) { return !g.revoked && g.expires > Date.now(); });
      box.innerHTML = '<div class="row" style="gap:8px;align-items:center"><b>🔌 Partner API access</b><span class="muted" style="font-size:12px">Lets a named partner\'s application read ' + esc(org || 'this client') + '\'s ESG data, evidence and reports. Every call is signed with the partner\'s own key and logged.</span><span class="sp"></span><button class="btn btn-sm" type="button" data-apinew="1">＋ Give a partner access</button></div>' +
        (G.length ? '<table class="tbl esg-tbl" style="margin-top:6px;font-size:12.5px"><thead><tr><th>Partner</th><th>Key id</th><th>May read</th><th>Ends</th><th>Last used</th><th></th></tr></thead><tbody>' + G.slice().reverse().map(function (g) {
          return '<tr' + (g.revoked ? ' style="opacity:.55"' : '') + '><td><b>' + esc(g.partner) + '</b><br><small class="muted">' + esc(g.alg) + (g.lockedOnly ? ' · signed-off data only' : '') + '</small></td><td><code>' + esc(g.keyId) + '</code></td><td>' + esc(g.scopes.join(', ')) + '</td><td>' + (g.revoked ? 'Revoked ' + esc(dmy2(g.revoked.at)) : esc(dmy2(g.expires))) + '</td><td>' + (g.lastUsed ? esc(dmy2(g.lastUsed)) + ' (' + g.calls + ' calls)' : 'Not yet') + '</td>' +
            '<td style="white-space:nowrap"><button class="btn btn-sm" type="button" data-apilog="' + esc(g.keyId) + '">Log</button>' + (g.revoked ? '' : ' <button class="btn btn-sm" type="button" data-apirev="' + esc(g.keyId) + '">Revoke</button>') + '</td></tr>'; }).join('') + '</tbody></table>' : '<p class="muted" style="margin:6px 0 0;font-size:12.5px">No partner has access. ' + (live.length ? '' : 'Nothing leaves Champ until you give access here.') + '</p>');
      box.querySelectorAll('[data-apinew]').forEach(function (x) { x.onclick = apiNew; });
      box.querySelectorAll('[data-apirev]').forEach(function (x) { x.onclick = function () { var why = prompt('Revoke this key now? The partner\'s application stops at once. Why (for the record)?'); if (why == null) return; api('apiGrantRevoke', { keyId: x.getAttribute('data-apirev'), why: why }).then(function () { toast('🔌 Key revoked'); paint(); }, fail); }; });
      box.querySelectorAll('[data-apilog]').forEach(function (x) { x.onclick = function () { api('apiGrantLog', { keyId: x.getAttribute('data-apilog') }).then(function (d) { var L = d.log || [];
        M.modal('<h2>🔌 Calls with ' + esc(x.getAttribute('data-apilog')) + '</h2>' + (L.length ? '<table class="tbl esg-tbl" style="font-size:12.5px"><thead><tr><th>When</th><th>From</th><th>Request</th><th>Result</th></tr></thead><tbody>' + L.map(function (l) { return '<tr><td>' + esc(new Date(l.at).toLocaleString('en-AU')) + '</td><td>' + esc(l.ip || '') + '</td><td><code>' + esc(l.path || '') + '</code></td><td>' + (l.status < 400 ? '✓ ' + l.status : '✗ ' + l.status + ' ' + esc(l.error || '')) + '</td></tr>'; }).join('') + '</tbody></table>' : '<p class="muted">No calls yet.</p>') + '<div class="row" style="margin-top:10px"><button class="btn" type="button" data-close>Close</button></div>'); }, fail); }; });
    }, function (e) { box.innerHTML = '🔌 <b>Partner API access</b> <span class="muted">' + esc(e.message) + '</span>'; }); };
    var apiNew = function () { var y = new Date(Date.now() + 365 * 864e5).toISOString().slice(0, 10);
      M.modal('<h2>🔌 Give a partner access to ' + esc(org) + '</h2><p class="muted" style="margin:4px 0 10px">The partner sends you their <b>certificate</b> (the public part of the key in their HSM). Never accept or paste a private key.</p>' +
        '<label class="esg-f"><span>Partner (person and company)</span><input id="apiP" maxlength="120" placeholder="e.g. Peter Day, his company"></label><label class="esg-f"><span>Partner\'s technical contact email</span><input id="apiC" maxlength="160"></label>' +
        '<label class="esg-f"><span>Certificate (PEM)</span><textarea id="apiCert" rows="6" placeholder="-----BEGIN CERTIFICATE-----" style="font:12px monospace"></textarea></label>' +
        '<div style="margin:6px 0"><b style="font-size:13px">May read</b>' + [['data', 'ESG data and calculated results'], ['evidence', 'Evidence files in the Sustainability Vault'], ['reports', 'Written statement and report, and the auditor\'s evidence packs']].map(function (x) { return '<label style="display:flex;gap:8px;align-items:center;font-size:13px;margin:3px 0"><input type="checkbox" data-apis="' + x[0] + '" checked style="width:auto"> ' + esc(x[1]) + '</label>'; }).join('') +
        '<label style="display:flex;gap:8px;align-items:center;font-size:13px;margin:6px 0"><input type="checkbox" id="apiL" style="width:auto"> Signed-off (locked) data only</label></div>' +
        '<div class="row" style="gap:10px"><label class="esg-f"><span>Access ends</span><input id="apiE" type="date" value="' + y + '"></label><label class="esg-f"><span>Partner\'s IP addresses (optional)</span><input id="apiIp" placeholder="e.g. 203.0.113.10, 203.0.113.11"></label></div>' +
        '<div class="row" style="gap:6px;margin-top:12px"><button class="btn btn-gold" type="button" id="apiGo">Give access</button><button class="btn" type="button" data-close>Cancel</button></div>');
      $('#apiGo').onclick = function () { var sc = []; document.querySelectorAll('#modal [data-apis]').forEach(function (c) { if (c.checked) sc.push(c.getAttribute('data-apis')); });
        api('apiGrantCreate', { orgName: org, partner: $('#apiP').value, contact: $('#apiC').value, cert: $('#apiCert').value, scopes: sc, lockedOnly: $('#apiL').checked, expires: $('#apiE').value, ips: $('#apiIp').value }).then(function (d) { var g = d.grant;
          M.modal('<h2>🔌 Access given</h2><p>Send <b>' + esc(g.partner) + '</b> these two details (they are not secret: only their HSM can sign):</p><table class="tbl esg-tbl" style="font-size:13px"><tr><td>Base URL</td><td><code>' + esc(location.origin) + '/api/v1</code></td></tr><tr><td>Key id</td><td><code>' + esc(g.keyId) + '</code></td></tr><tr><td>Certificate fingerprint (SHA-256)</td><td><code style="font-size:11px">' + esc(g.fp) + '</code></td></tr></table><p class="muted" style="font-size:12.5px">Ask the partner to read the fingerprint back to you by phone before first use.</p><div class="row" style="margin-top:10px"><button class="btn" type="button" data-close>Done</button></div>');
          paint(); }, fail); }; };
    paint(); }
  M.esgScenBlocks = function (full) { return scenBlocks(full); };
  function auDeclaration(D) {   // 🇦🇺 the directors' declaration, as its own closing chapter of an Australian report or statement
    var A = (V.calc || {}).asrs, dec = A && A.declaration; if (!dec || !D || !D.chapters || D.chapters.some(function (c) { return c.title === dec.title; })) return D;
    var no = D.chapters.reduce(function (m, c) { return Math.max(m, +c.no || 0); }, 0) + 1, bl = [{ t: 'p', text: dec.body }, { t: 'p', text: dec.after }];
    if ((dec.signed || []).length) bl.push({ t: 'table', head: ['Director', 'Signature'], rows: dec.signed.map(function (n) { return [n, '']; }), widths: [3, 2] });
    bl.push({ t: 'p', text: 'Dated: ' + (dec.date || '') });
    D.chapters.push({ no: no, title: dec.title, kicker: 'Sustainability report', blocks: bl }); return D;
  }
  function enrich(D, kind) {
    var X = F(), c = X.c, em = X.em, e = X.e, w = e.workforce || {}, rs = e.resources || {}, cb = e.carbon || {}, s3 = e.scope3 || {}, P = c.price, rep = kind === 'report', small = !rep;
    var find = function (re) { return D.chapters.filter(function (x) { return !x.divider && re.test(x.title); })[0]; };
    var first = function (re, blocks) { var ch0 = find(re); if (ch0 && blocks.length) ch0.blocks = blocks.concat(ch0.blocks); };   // the year's highlights open their pillar, ahead of everything else
    var add = function (re, blocks, at) { var ch0 = find(re); if (!ch0) return; blocks = blocks.filter(Boolean); if (!blocks.length) return; if (at === 'top') ch0.blocks.splice(ch0.blocks[0] && ch0.blocks[0].t === 'stats' ? 1 : 0, 0, blocks[0]), blocks.slice(1).forEach(function (b0, i) { ch0.blocks.splice((ch0.blocks[0] && ch0.blocks[0].t === 'stats' ? 2 : 1) + i, 0, b0); }); else ch0.blocks = ch0.blocks.concat(blocks); };
    var scopes = donut('Footprint by scope (tCO2e)', [['Scope 1', em.s1t], ['Scope 2', em.s2loc], ['Scope 3', em.s3t]], nf(em.total), 'tCO2e', small ? 48 : 60);
    var s1 = donut('Scope 1 by source (tCO2e)', [['Diesel', em.s1.diesel], ['Petrol', em.s1.petrol], ['Jet fuel', em.s1.jet], ['LPG', em.s1.lpg], ['Natural gas', em.s1.gas], ['Refrigerants', em.s1.refrig]], nf(em.s1t), 'tCO2e');
    var vsSector = em.intensity != null && em.bench ? bar('Emissions intensity against the sector (tCO2e per $M revenue)', [['Us', em.intensity], ['Sector (indicative)', em.bench]], '', 30) : null;
    var s2 = bar('Scope 2: location and market based (tCO2e)', [['Location based', em.s2loc], ['Market based', em.s2mkt]], '', 30);
    var renew = cb.elec > 0 ? donut('Electricity bought (MWh)', [['Renewable', cb.green || 0], ['Grid', cb.elec - (cb.green || 0)]], nf((cb.green || 0) / cb.elec * 100, 0) + '%', 'renewable electricity', 50) : null;
    var waste = s3.landfill != null || s3.recycled != null ? donut('Waste (tonnes)', [['Recycled or recovered', s3.recycled], ['Landfill', s3.landfill]], rs.divertPct != null ? rs.divertPct + '%' : '', rs.divertPct != null ? 'diverted' : '', 50) : null;
    var gender = w.fte && w.women != null ? donut('Workforce by gender', [['Women', w.women], ['Men and other', w.fte - w.women]], (c.soc.womenPct || 0) + '%', 'women', 50) : null;
    var mgmt = bar('Women at each level (%)', [['Workforce', c.soc.womenPct], ['Management', c.soc.womenMgmtPct], ['Board', c.gov.boardWomenPct]], '%', 34);
    var safety = bar('Safety this year', [['Recordable injuries', w.injuries], ['LTIFR', w.ltifr], ['Fatalities', w.deaths]], '', 30);
    var pillars = bar('ESG scores (out of 100)', [['Environment', c.env.score], ['Social', c.soc.score], ['Governance', c.gov.score], ['Overall ESG', c.esg]], '', 40);
    var cover = (e.std || []).length ? bar('Disclosure coverage by standard (%)', (e.std || []).map(function (s0) { return [stdShort(s0), c.coverage[s0] || 0]; }), '%', 44) : null;
    var avCat = Object.keys(c.avoid.byCat || {}).length > 1 ? donut('Avoided emissions by kind (tCO2e)', Object.keys(c.avoid.byCat).map(function (k) { return [k, c.avoid.byCat[k]]; }), nf(c.avoid.total), 'tCO2e avoided') : bar('Avoided emissions by kind (tCO2e)', Object.keys(c.avoid.byCat || {}).map(function (k) { return [k, c.avoid.byCat[k]]; }), '', 30);
    var avFoot = c.avoid.total ? bar('Our footprint and what our solutions avoid (tCO2e)', [['Our footprint (Scope 1-3)', em.total], ['Avoided by our solutions', c.avoid.total]], '', 30) : null;
    var cbam = (P.cbam || []).length ? bar('Embedded emissions in CBAM goods (tCO2e)', P.cbam.map(function (x) { return [x.market + ' ' + x.good, x.emb]; }), '', 34) : null;
    var credUse = Object.keys(P.byUse || {}).length > 1 ? donut('Carbon credits by use (tCO2e)', Object.keys(P.byUse).map(function (k) { return [k, P.byUse[k]]; }), nf(P.creditT), 'tCO2e') : null;
    var s3bar = bar('Scope 3 by category (tCO2e)', Object.keys(em.s3 || {}).map(function (k) { return [({ capex: 'Capital goods', fuelEnergy: 'Fuel and energy upstream', purch: 'Purchased goods', freight: 'Freight', landfill: 'Landfill', recycled: 'Recycling', air: 'Flights', car: 'Car travel', hotel: 'Hotels', commute: 'Commuting', water: 'Water' })[k] || k, em.s3[k]]; }).sort(function (a, z) { return (z[1] || 0) - (a[1] || 0); }), '', 50);
    var trend = TREND[orgKey((e.org || {}).name)];
    var strip = function (re, goals) { var ch0 = find(re), img = ch0 && SDGI ? sdgStrip(goals) : null; if (img) ch0.blocks.splice(0, 0, img); };
    if (rep) {
      var SR0 = sdgRows(X, (V.docs.report || {}).sections || {}), top = SR0.filter(function (x) { return /high/i.test(x.rel); }).map(function (x) { return x.n; }); if (!top.length) top = SR0.filter(function (x) { return x.metric; }).map(function (x) { return x.n; }).slice(0, 6);
      [[/^Sustainability strategy/, top.slice(0, 6)], [/^Stakeholder engagement/, [17]], [/^Governance of sustainability/, [16, 17]], [/^Ethics and integrity/, [16]], [/^Risk management/, [16]], [/^Cyber, privacy/, [9, 16]], [/^Climate governance/, [13]], [/^Risks and opportunities/, [13]], [/^Scenario analysis/, [11, 13]],
        [/^Metrics, targets/, [7, 13]], [/^Greenhouse gas/, [13]], [/^Energy$/, [7, 13]], [/^Water and waste/, [6, 12, 14]], [/^Biodiversity/, [14, 15]], [/^Avoided emissions/, [7, 9, 13]], [/^Carbon pricing/, [13, 17]], [/^Our people/, [4, 8]], [/^Health and safety/, [3, 8]],
        [/^Diversity, equity/, [5, 10]], [/^Human rights/, [8, 10, 16]], [/^Communities, suppliers/, [1, 11, 17]], [/^Governance performance/, [16]]].forEach(function (x) { strip(x[0], x[1]); });
      add(/^Message from the CEO/, [scopes, pillars]);
      ACHSEEN = {}; [[/^Climate governance and strategy/, ['C']], [/^Greenhouse gas emissions/, ['E']], [/^Our people/, ['S']], [/^Governance of sustainability/, ['G']]].forEach(function (x) { if (find(x[0])) first(x[0], highlights(x[1], false)); });   // chapters first: their achievements take their photos, the review shows the rest
      { var iC = D.chapters.indexOf(find(/^Message from the CEO/)); if (iC >= 0) D.chapters.splice(iC + 1, 0, { no: 0, title: 'The year in review', kicker: 'Progress', blocks: yearReview('report') }); }
      add(/^Materiality$/, [matrixImg(X)]);
      add(/^Greenhouse gas emissions/, [s1, s2, vsSector, s3bar]);
      add(/^Energy$/, [renew]);
      add(/^Water and waste/, [waste]);
      add(/^Avoided emissions and carbon credits/, [avFoot, avCat], 'top');
      add(/^Carbon pricing, CBAM/, [cbam, credUse]);
      add(/^Our people/, [gender]);
      add(/^Health and safety/, [safety]);
      add(/^Diversity, equity/, [mgmt]);
      add(/^Governance performance/, [radarImg(c.gov.radar)]);
      add(/^ESG scorecard/, [cover]);
      var tb = trendBlocks(trend, false);
      if (tb) { var at = D.chapters.indexOf(find(/^Targets and roadmap/)); if (at > 0) D.chapters.splice(at, 0, { no: 0, title: 'Progress year on year', kicker: 'Trend', blurb: 'The GKH ESG Progress Index and the path to our emissions target', blocks: [{ t: 'p', text: 'These figures come from the Sustainability vault: the ESG reports of each year and the data gathered month by month. The index starts at 100 in the base year and rises as the organisation improves; the emissions are set against the straight path to the reduction target.' }].concat(tb) }); }
      var n0 = 0; D.chapters.forEach(function (x) { if (!x.divider) x.no = ++n0; }); var cur = null; D.chapters.forEach(function (x) { if (x.divider) { cur = x; x.list = []; } else if (cur) cur.list.push([('0' + x.no).slice(-2), x.title]); });
    } else if (!D._lim) {   // the statement keeps to 15 pages: a few charts, only at full size
      [[/^Environment and climate/, [6, 7, 12, 13]], [/^Social$/, [3, 5, 8, 10]], [/^Governance performance/, [16, 17]], [/^Avoided emissions/, [7, 9, 13]]].forEach(function (x) { strip(x[0], x[1]); });
      add(/^Environment and climate/, [scopes, renew]);
      add(/^Social$/, [gender, safety], 'top');
      add(/^Governance performance/, [pillars], 'top');
      add(/^Material topics/, [matrixImg(X)]);

      var tb2 = trendBlocks(trend, true); if (tb2) add(/^Targets and outlook/, tb2, 'top');
    }
    if (!rep) {   // the year in review and each pillar's highlights stay in every version of the statement, compact ones included (shorter when the page limit bites)
      D_LIM = D._lim || 0;
      ACHSEEN = {}; [[/^Environment and climate/, ['C', 'E']], [/^Social$/, ['S']], [/^Governance performance/, ['G']]].forEach(function (x) { if (find(x[0])) first(x[0], highlights(x[1], true, D._lim)); });
      { var iL = D.chapters.indexOf(find(/^Message from leadership/)); if (iL >= 0) D.chapters.splice(iL + 1, 0, { no: 0, title: 'The year in review', kicker: 'Progress', blocks: yearReview('statement') }); }
      D_LIM = 0; var n1 = 0; D.chapters.forEach(function (x) { if (!x.divider) x.no = ++n1; });   // number the chapters again after the insert
    }
    return D;
  }
  // 📘 every statement or report made is filed in the organisation's Sustainability vault, tagged with the company and the year (a new copy replaces the earlier one of the same name)
  function toVault(kind, r, snap) {
    snap = snap || { e: V.e, N: V.docs[kind], org: JSON.parse(JSON.stringify(V.e.org || {})), id: V.e.id }; var o = snap.org || {}, ent = { id: snap.id }, name = r.name || ((o.name || 'Report') + (kind === 'report' ? ' ESG report' : ' Sustainability statement')), blob = r.blob, today = new Date().toISOString().slice(0, 7);
    var yr = String(o.year || '').trim() || (o.to ? 'FY' + o.to.slice(0, 4) : ''), tags = [o.name || '', yr, kind === 'report' ? 'ESG report' : 'Sustainability statement', 'Published ' + new Date().getFullYear()].filter(Boolean);
    var key = orgKey(o.name);
    if (!key || !blob) return Promise.resolve(null);
    return api('esgVaultOpen', { key: key, name: o.name }).then(function () { return api('esgVaultUrl', { key: key, name: name }); }).then(function (u) {
      if (u && u.r2) return fetch(u.url, { method: 'PUT', headers: { 'Content-Type': blob.type || 'application/octet-stream' }, body: blob }).then(function (x) { if (!x.ok) throw new Error('upload ' + x.status); return { r2Key: u.key }; });
      if (blob.size > 3.5 * 1024 * 1024) throw new Error('the file is over 3.5 MB and file storage (R2) is not set up');
      return new Promise(function (res, rej) { var rd = new FileReader(); rd.onload = function () { res({ file: String(rd.result).replace(/^data:[^,]*,/, '') }); }; rd.onerror = rd.onabort = function () { rej(new Error('the file could not be read')); }; rd.readAsDataURL(blob); });
    }).then(function (st) { return api('esgVaultAdd', { key: key, period: /^\d{4}-\d{2}/.test(o.to || '') ? String(o.to).slice(0, 7) : today,   // filed under the last month of the year it reports on, not the day it was made
      folder: 'reports', name: name, type: blob.type, size: blob.size, r2Key: st.r2Key || '', file: st.file || '', tags: tags, auto: true, replace: true, reportId: ent.id,
      note: (kind === 'report' ? 'ESG report' : 'Sustainability statement') + ' for ' + (yr || 'the year') + ((snap.N || {}).ver ? ', narrative v' + snap.N.ver : ', no narrative yet') }); }).then(function (x) { return x.doc; });
  }
  // the report a document is made from stays fixed from the press of the button to the filing in the vault
  function makeDoc(kind, fmt, win) {
    var lang = $('#dLang').value, msg = $('#dMsg'), say = function (t) { if (msg) msg.innerHTML = t ? '<span class="ask-think">' + esc(t) + '</span>' : ''; };
    if (!M.studio) { if (win) win.close(); return fail(new Error('The document designer did not load. Reload the page.')); }
    THEME = $('#dTheme').value || 'forest';
    var snap = { e: V.e, docs: V.docs, N: V.docs[kind], org: JSON.parse(JSON.stringify(V.e.org || {})), id: V.e.id },   // the organisation as it was when the document started: filing never reads a later edit
      same = function () { if (V.e !== snap.e) throw new Error('Another report was opened while this one was being prepared. Go back to it and make the document again.'); };
    var k0 = orgKey(snap.org.name), build = function (lim) { same(); var D0 = (kind === 'report' ? reportDoc : statementDoc)(snap.N, lang, lim); D0.theme = THEME; D0.photos = photosOf(snap.id).map(function (p) { return p.u; }).slice(0, kind === 'report' && lim >= 3 ? 0 : kind === 'report' && lim >= 2 ? 4 : 99); D0.closing = CLOSE[snap.id] || null; var PS = photoSet(snap.id); D0.photoSets = { leader: (PS.leader || [])[0] ? PS.leader[0].u : '', gen: PS.gen.map(function (p) { return p.u; }), E: PS.E.map(function (p) { return p.u; }), S: PS.S.map(function (p) { return p.u; }), G: PS.G.map(function (p) { return p.u; }) }; D0._lim = lim; return auDeclaration(acronyms(enrich(D0, kind))); };
    say('Gathering the figures…'); DL = lang || 'en'; DONE = {};
    var words = function () { if (DL === 'en' || !window.ChampI18n) return null; WANT = {}; try { build(0); } catch (x) { /* the real build reports it */ } var L = Object.keys(WANT); WANT = null;   // the words of the charts, asked for once
      return L.length ? window.ChampI18n.strings(L.concat(SC.sdgs || []), DL).catch(function () { return null; }) : null; };
    return Promise.all([api('esgVaultGet', { key: k0 }).then(function (a) { TREND[k0] = a; }, function () { TREND[k0] = null; }), loadSdg(), loadProg(snap.id), api('esgPolicyStatus', { id: snap.id }).then(function (d) { POLX[snap.id] = d; }, function () { POLX[snap.id] = null; }), loadPhotos(snap.id).then(function () { return closingPrep(snap); }), achCollages({ id: snap.id, achieve: (snap.e || {}).achieve })])
      .then(words).then(function () { return makeDoc2(kind, fmt, lang, build, say, snap, win); }).then(function (r) { DL = 'en'; return r; }, function (e) { DL = 'en'; say(''); if (win) win.close(); fail(e); });
  }
  // 🏢 the logo for the cover's top right corner, on a dark cover: dark lettering turned white (colours kept), as on the back cover
  function coverLogo(e) { var lg = ((e || {}).brand || {}).logo; if (!lg) return Promise.resolve('');
    return imgLoad(e.id, lg).then(function (u) { if (!u) return ''; return new Promise(function (ok) { var im = new Image(); im.onload = function () { try { var k = Math.min(1, 600 / im.width, 240 / im.height), c = document.createElement('canvas'); c.width = Math.max(1, Math.round(im.width * k)); c.height = Math.max(1, Math.round(im.height * k)); var g = c.getContext('2d'); g.drawImage(im, 0, 0, c.width, c.height);
      var Q = g.getImageData(0, 0, c.width, c.height), d = Q.data; for (var q = 0; q < d.length; q += 4) { if (d[q + 3] < 10) continue; var mx = Math.max(d[q], d[q + 1], d[q + 2]) / 255, mn = Math.min(d[q], d[q + 1], d[q + 2]) / 255; if ((mx + mn) / 2 < 0.3) d[q] = d[q + 1] = d[q + 2] = 255; } g.putImageData(Q, 0, 0); ok(c.toDataURL('image/png')); } catch (x) { ok(u); } }; im.onerror = function () { ok(''); }; im.src = u; }); }); }
  // 👥 the consultants in action for the PDF and Word: one picture laid out like the magazine's frames (2 side by side, 3 with a large
  //    first photo, 4 in a grid), each with its caption, placed after the first paragraph of "Our people" (the Report) or "Social" (the Statement)
  function teamCollage(id) {
    var S = photoSet(id), T = (S.team || []).filter(function (p) { return p && p.u; }).slice(0, S.teamN || 4); if (!T.length) return Promise.resolve(null);
    return Promise.all(T.map(function (p) { return new Promise(function (ok) { var im = new Image(); im.onload = function () { ok(im); }; im.onerror = function () { ok(null); }; im.src = p.u; }); })).then(function (I) {
      var W = 1600, G = 28, CAP = T.some(function (p) { return p.c; }) ? 54 : 0, n = T.length, cells = [];
      var cw2 = (W - G) / 2, h2 = Math.round(cw2 * 2 / 3);
      if (n === 1) cells = [[0, 0, W, Math.round(W * 2 / 3)]];
      else if (n === 2) cells = [[0, 0, cw2, h2], [cw2 + G, 0, cw2, h2]];
      else if (n === 3) { var bw = Math.round((W - G) * 1.4 / 2.4), sw = W - G - bw, sh = Math.round(sw * 2 / 3); cells = [[0, 0, bw, sh * 2 + CAP + G], [bw + G, 0, sw, sh], [bw + G, sh + CAP + G, sw, sh]]; }
      else cells = [[0, 0, cw2, h2], [cw2 + G, 0, cw2, h2], [0, h2 + CAP + G, cw2, h2], [cw2 + G, h2 + CAP + G, cw2, h2]];
      var H = Math.max.apply(null, cells.map(function (c, i) { return c[1] + c[3] + (n === 3 && i === 0 ? 0 : CAP); })), cv = document.createElement('canvas'); cv.width = W; cv.height = H;
      var g = cv.getContext('2d'); g.fillStyle = '#ffffff'; g.fillRect(0, 0, W, H);
      cells.forEach(function (c, i) { var im = I[i], x = c[0], y = c[1], w = c[2], h = c[3] - (n === 3 && i === 0 ? CAP : 0);
        g.save(); g.beginPath(); if (g.roundRect) g.roundRect(x, y, w, h, 22); else g.rect(x, y, w, h); g.clip(); g.fillStyle = '#e8eee9'; g.fillRect(x, y, w, h);
        if (im) { var k = Math.max(w / im.width, h / im.height), dw = im.width * k, dh = im.height * k; g.drawImage(im, x + (w - dw) / 2, y + (h - dh) / 2, dw, dh); } g.restore();
        if (T[i].c) { g.fillStyle = '#5b6470'; g.font = 'italic 26px Poppins, Arial, sans-serif'; g.textBaseline = 'top'; var t = T[i].c; while (g.measureText(t).width > w && t.length > 4) t = t.slice(0, -2); if (t !== T[i].c) t = t.replace(/\s*\S*$/, '') + '…'; g.fillText(t, x + 2, y + h + 14); } });
      return { url: cv.toDataURL('image/jpeg', 0.86), w: W, h: H };
    }).catch(function () { return null; });
  }
  function addTeam(D, img) {
    if (!img || !D || !D.chapters) return D; var C = D.chapters, c = C.filter(function (x) { return /^Our people\b/i.test(x.title || ''); })[0] || C.filter(function (x) { return /^Social$/i.test(x.title || ''); })[0];
    if (!c || (c.blocks || []).some(function (b) { return b.team; })) return D;
    var B = (c.blocks || []).slice(), k = B.findIndex(function (b) { return b.t === 'p'; }); B.splice(k >= 0 ? k + 1 : 0, 0, { t: 'image', team: true, url: img.url, iw: img.w, ih: img.h, title: 'Our consultants in action', wpx: 640 }); c.blocks = B; return D;
  }
  function makeDoc2(kind, fmt, lang, build, say, snap, win) {
    if (fmt !== 'mag' && !build._team) return teamCollage(snap.id).then(function (img) { var b0 = build, b1 = function (lim) { return addTeam(b0(lim), img); }; b1._team = true; return makeDoc2(kind, fmt, lang, b1, say, snap, win); });
    if (fmt === 'mag') { var Dm = build(0); Dm.industry = snap.org.industry || ''; Dm.country = snap.org.country || '';
      // 🖼 the magazine's photo layout lives on the server (R2): every language and every computer gets the same photo in each place.
      //    A swap changes one place; the first English magazine keeps the photos it used. Photos already fetched are kept in this browser.
      var PS0 = photoSet(snap.id), pre = kind + '|', lang0 = (lang || 'en'), lay = { slots: {} };
      Dm.team = { n: PS0.teamN || 4, items: (PS0.team || []).map(function (p) { return { u: p.u, c: p.c || '' }; }) };   // 👥 the consultant photos for "Our people"
      Dm.photoLib = PS0.gen.concat(PS0.E, PS0.S, PS0.G, PS0.leader || [], PS0.back || [], PS0.team || []).map(function (p) { return p.u; }).filter(function (u, i, a) { return u && a.indexOf(u) === i; });
      var cacheGet = function (h) { return idbDo('readonly', function (st) { return st.get('mag:' + h); }).catch(function () { return null; }); };
      var cachePut = function (h, u) { return idbDo('readwrite', function (st) { return st.put(u, 'mag:' + h); }).catch(function () {}); };
      var fetchPhoto = function (h) { return cacheGet(h).then(function (u) { return u || M.api('esgMagPhoto', { id: snap.id, h: h }).then(function (r) { if (r && r.url) cachePut(h, r.url); return r && r.url; }, function () { return null; }); }); };
      var layoutLoad = M.api('esgMagLayout', { id: snap.id, kind: kind }).then(function (r) { lay = r || { slots: {} }; var keys = Object.keys(lay.slots || {}); Dm.pins = {};
        Object.keys(PS0.pins || {}).forEach(function (k) { if (k.indexOf(pre) === 0) Dm.pins[k.slice(pre.length)] = PS0.pins[k]; });   // swaps made before the layout was kept on the server, then the server's layout over them
        return Promise.all(keys.map(function (k) { return fetchPhoto(lay.slots[k]).then(function (u) { if (u) Dm.pins[k] = u; }); })); }, function () {
        Dm.pins = {}; Object.keys(PS0.pins || {}).forEach(function (k) { if (k.indexOf(pre) === 0) Dm.pins[k.slice(pre.length)] = PS0.pins[k]; }); });   // offline: the swaps kept in this browser
      var keepSlot = function (slot, u) { return M.api('esgMagPhotoPut', { id: snap.id, kind: kind, slot: slot, data: u }).then(function (r) { if (r && r.h) { lay.slots[slot] = r.h; cachePut(r.h, u); } return r; }); };
      Dm.onPin = function (slot, u) {
        var tm = /^team:([0-3])$/.exec(slot); if (tm) { if (!u) return; var st0 = Object.assign(emptySet(), photoSet(snap.id)), T = (st0.team || []).slice(), ti = Math.min(+tm[1], T.length);   // 👥 a consultant photo swapped in the magazine goes into the photo panel's group
          T[ti] = { u: u, c: (T[ti] && T[ti].c) || '' }; st0.team = T.slice(0, 4); var ro0 = (PHOTOS[snap.id] || {})._ro; PHOTOS[snap.id] = st0; syncLib(snap.id, st0); if (!ro0) idbDo('readwrite', function (st) { return st.put(st0, snap.id); }).catch(function () {}); return; }
        (u ? keepSlot(slot, u) : M.api('esgMagLayoutSet', { id: snap.id, kind: kind, slots: (function () { var o = {}; o[slot] = null; return o; })() }).then(function () { delete lay.slots[slot]; }))
          .catch(function () { toast('The photo is changed in the magazine, but Champ could not keep it for next time.', true); });
        var set = Object.assign(emptySet(), photoSet(snap.id)); set.pins = Object.assign({}, set.pins); if (u) set.pins[pre + slot] = u; else delete set.pins[pre + slot];   // and in this browser, for when the server cannot be reached
        var ro = (PHOTOS[snap.id] || {})._ro; PHOTOS[snap.id] = set; if (!ro) idbDo('readwrite', function (st) { return st.put(set, snap.id); }).catch(function () {}); };
      // after an English magazine (or the first one in any language): keep the photo of every place not in the layout yet
      var keepLayout = function (slots) { if (!slots || !(lang0 === 'en' || !Object.keys(lay.slots || {}).length)) return; var todo = Object.keys(slots).filter(function (k) { return !lay.slots[k] && /^data:image\/(jpeg|png|webp);base64,/.test(slots[k]); });
        var next = function () { var k = todo.shift(); if (!k) return; keepSlot(k, slots[k]).then(next, next); }; next(); };
      say('Designing the magazine edition…'); return Promise.all([brandPrep(V.e).catch(function () {}), coverLogo(snap.e).then(function (u) { if (u) Dm.coverLogo = u; }, function () {}), layoutLoad]).then(function () { return M.mag.make(Dm, win, MAGST, say); }).then(function (r) { try { keepLayout(r && r.slots); } catch (x) { /* kept next time */ } return r; }).then(function (r) { say(''); toast('Magazine edition open in a new tab, ' + r.photos + ' photo' + (r.photos === 1 ? '' : 's') + ': change any photo with 🖼 Swap photos, then Save as PDF'); }); }
    if (fmt === 'preview') { var Dp = build(0); say('Laying out the first pages…');   // 👁 the first two pages in the chosen colour scheme, in a window here
      return M.studio._.fonts().then(function () { return M.studio.translate(Dp); }).then(function () { return M.studio._.prep(Dp); }).then(function () { say('');
        var h = M.studio.html(Dp), pages = h.split('<div class="pg'), two = (pages.slice(0, 3).join('<div class="pg') + '</body></html>').replace('</style>', '.pg{max-height:297mm}</style>');   // two pages at most, also for a statement that flows on one long page
        M.modal('<h2>👁 Preview: ' + esc((M.studio.themes().filter(function (t) { return t.id === THEME; })[0] || {}).name || THEME) + '</h2><p class="muted" style="margin:4px 0 10px">The first two pages as the PDF will look. Change the colour scheme and preview again until it suits.</p><iframe class="doc-prev" title="Preview of the first two pages" sandbox srcdoc="' + esc(two) + '"></iframe><div class="actions" style="justify-content:flex-end"><button class="btn" data-close type="button">Close</button></div>'); }); }
    var D = build(0), file = function (r) { toast('Filing a copy in the Sustainability vault…'); return toVault(kind, r, snap).then(function (f) { if (f) toast('Filed in the Sustainability vault: ' + f.tags.join(' · ')); }, function (e) { toast('Not filed in the vault: ' + e.message); }); };
    if (fmt === 'pdf' && M.studio.needsPrint(D)) {   // a script the PDF fonts do not cover: the browser prints it; the vault keeps the Word version
      say('Laying out…'); return M.studio.print(D, win || window.open('', '_blank')).then(function () { say(''); toast('Print view open: choose “Save as PDF”'); return M.studio.docx(build(0)).then(file); });
    }
    say(fmt === 'pdf' ? 'Designing the PDF…' : 'Designing the Word file…');
    // the statement stays within 15 pages, the ESG report at 100 or fewer: each try is a little tighter; the Word file uses the level the PDF needed
    var SZ0 = (V.calc || {}).size, MAXP = kind === 'statement' ? 15 : SZ0 && SZ0.sme ? 40 : 100, TOP = kind === 'statement' ? 2 : 3, lim0 = fmt === 'pdf' ? 0 : LIMNEED[snap.id + ':' + kind] || 0;
    var run = function (lim, D1) { return M.studio[fmt](D1).then(function (r) { if (fmt === 'pdf' && r.pages > MAXP && lim < TOP) return run(lim + 1, build(lim + 1)); if (fmt === 'pdf') { LIMNEED[snap.id + ':' + kind] = lim; if (r.pages > MAXP) toast('This ' + (kind === 'statement' ? 'statement' : 'report') + ' is ' + r.pages + ' pages, over the ' + MAXP + '-page limit even at its tightest: shorten long text fields or choose fewer standards, then write it again.', true); } return r; }); };
    return run(lim0, lim0 ? build(lim0) : D).then(function (r) { M.report.save(r.blob, r.name); say(''); toast((fmt === 'pdf' ? 'PDF' : 'Word') + ' ready' + (r.pages ? ': ' + r.pages + ' pages' : '')); return file(r); });
  }
  var LIMNEED = {};   // how tight each document had to be to fit its page limit, so the Word file matches the PDF
  // shared pieces for both documents
  function F() {
    var e = V.e, c = V.calc, o = e.org || {}, em = c.em, w = e.workforce || {}, b = e.board || {}, t = e.ethics || {};
    var fac = function (k, setK) { var v = (e.carbon || {})[k]; return v != null ? v : (SC.factorSets[(e.carbon || {}).fset] || SC.factorSets.IPCC)[setK]; };
    var ghg = [['Scope 1', 'Diesel', (e.carbon || {}).diesel, 'L', fac('fDiesel', 'diesel'), em.s1.diesel], ['Scope 1', 'Petrol', (e.carbon || {}).petrol, 'L', fac('fPetrol', 'petrol'), em.s1.petrol], ['Scope 1', 'Jet fuel', (e.carbon || {}).jet, 'L', fac('fJet', 'jet'), em.s1.jet], ['Scope 1', 'LPG', (e.carbon || {}).lpg, 'L', fac('fLpg', 'lpg'), em.s1.lpg],
      ['Scope 1', 'Natural gas', (e.carbon || {}).gas, 'GJ', fac('fGas', 'gas'), em.s1.gas], ['Scope 1', 'Refrigerants', (e.carbon || {}).refrig, 'kg', (e.carbon || {}).refGwp || 1924, em.s1.refrig], ].concat((em.elecSites || []).length > 1 ? em.elecSites.map(function (x) { return ['Scope 2', 'Electricity, ' + x.country + ' (location-based)', x.mwh, 'MWh', x.factor * 1000, x.loc]; }) : [['Scope 2', 'Electricity (location-based)', (e.carbon || {}).elec, 'MWh', fac('fElec', 'elec') * 1000, em.s2loc]]).filter(function (r) { return r[5] != null; })
      .map(function (r) { return [r[0], { t: r[1], b: true }, { t: nf(r[2], 1), right: true }, r[3], { t: nf(r[4], 4), right: true }, { t: nf(r[5], 1), right: true }]; });
    if (ghg.length) { ghg.push([{ t: 'Total Scope 1 and 2 (location-based)', total: true }, '', '', '', '', { t: nf(em.s12, 1), total: true, right: true }]);
      if (em.s2mkt != null) { ghg.push(['Scope 2', { t: 'Electricity (market-based): grid factor on electricity not covered by renewable contracts or certificates', b: true }, { t: nf(Math.max(0, ((e.carbon || {}).elec || 0) - ((e.carbon || {}).green || 0)), 1), right: true }, 'MWh', '', { t: nf(em.s2mkt, 1), right: true }]);
        ghg.push([{ t: 'Total Scope 1 and 2 (market-based)', total: true }, '', '', '', '', { t: nf(em.s12mkt, 1), total: true, right: true }]); } }
    // ⚖️ the headline figures with their labels and bases, the same in every chapter
    var KF = c.kf || {}, bY = KF.base_year && typeof KF.base_year === 'object' ? KF.base_year : null, pc = function (v) { return v == null ? '–' : (v > 0 ? '+' : '') + nf(v, 1) + '%'; };
    var keyRows = [['Scope 1', em.s1t], ['Scope 2 (location-based)', em.s2loc], ['Scope 2 (market-based)', em.s2mkt], ['Scope 1 and 2 (location-based)', em.s12], ['Scope 1 and 2 (market-based)', em.s12mkt], ['Scope 3', em.s3t], ['Total Scope 1, 2 and 3 (location-based)', em.total], ['Total Scope 1, 2 and 3 (market-based)', em.totalMkt]]
      .filter(function (r) { return r[1] != null; }).map(function (r) { return [{ t: r[0], b: /Total|and 2/.test(r[0]) }, { t: nf(r[1]), right: true }, { t: !bY ? '–' : r[0] === 'Scope 1 and 2 (location-based)' ? pc(em.vsBaseLoc) : r[0] === 'Scope 1 and 2 (market-based)' ? pc(em.vsBaseMkt) : '–', right: true }]; });
    var keyNote = bY ? 'Change against the base year ' + bY.year + ' (' + nf(bY.tCO2e) + ' tCO2e, ' + String(bY.basis).toLowerCase() + '), a minus sign is a reduction. The base year covers Scope 1 and 2 only, so totals with Scope 3 are not compared with it.' : 'No base year recorded.';
    if (KF.target_progress && typeof KF.target_progress === 'object') keyNote += ' Target: ' + KF.target_progress.target + '; ' + KF.target_progress.reduction_expected_by_now_pct + '% reduction expected by now on a straight line, ' + (KF.target_progress.reduction_achieved_pct == null ? 'not measured' : nf(KF.target_progress.reduction_achieved_pct, 1) + '% achieved') + ': ' + KF.target_progress.status + '.';
    var S3N = { capex: 'Cat 2 Capital goods (estimate)', fuelEnergy: 'Cat 3 Fuel- and energy-related activities (estimate)', purch: 'Cat 1 Purchased goods and services', freight: 'Cat 4 Freight', landfill: 'Cat 5 Waste to landfill', recycled: 'Cat 5 Waste recycled', air: 'Cat 6 Flights', car: 'Cat 6 Car travel', hotel: 'Cat 6 Hotel nights', commute: 'Cat 7 Employee commuting', water: 'Water supply and treatment' };
    var s3 = Object.keys(S3N).filter(function (k) { return em.s3[k] != null; }).map(function (k) { return [S3N[k], { t: nf(em.s3[k], 1), right: true }]; });
    var people = [['Total workforce (FTE)', nf(w.fte)], ['Women in the workforce', c.soc.womenPct != null ? c.soc.womenPct + '%' : '–'], ['Women in management', c.soc.womenMgmtPct != null ? c.soc.womenMgmtPct + '%' : '–'], ['Under 18 / 18-40 / 41-55 / over 55', [w.under18, w.a18, w.a41, w.a55].map(function (x) { return x == null ? '–' : nf(x); }).join(' / ')],
      ['New hires / leavers', nf(w.hires) + ' / ' + nf(w.leavers)], ['Turnover', w.fte && w.leavers != null ? nf(w.leavers / w.fte * 100, 1) + '%' : '–'], ['Recordable injuries / fatalities', nf(w.injuries) + ' / ' + nf(w.deaths)], ['LTIFR', w.ltifr != null ? String(w.ltifr) : '–'], ['Safety training', w.safetyTrain != null ? w.safetyTrain + '%' : '–'], ['Training hours per employee', w.trainHrs != null ? String(w.trainHrs) : '–'], ['Gender pay gap', w.payGap != null ? w.payGap + '%' : '–'], ['Collective agreements', w.bargain != null ? w.bargain + '%' : '–']];
    var gov = [['Board size', nf(b.boardSize)], ['Women on the board', c.gov.boardWomenPct != null ? c.gov.boardWomenPct + '%' : '–'], ['Independent directors', b.indepPct != null ? b.indepPct + '%' : '–'], ['Sustainability committee', b.susCommittee || '–'], ['Independent director on it', b.indepSus || '–'], ['Code of conduct', t.code || '–'], ['Whistleblower policy', t.gWhistle || '–'], ['Anti-corruption policy', t.antiCorrupt || '–'], ['Confirmed corruption incidents', nf(t.corruptCases)], ['ESG in enterprise risk management', t.erm || '–'], ['Data breaches', nf(t.breaches)], ['GRI 2 alignment index', c.gov.gri + '%']];
    var idx = []; (e.std || []).forEach(function (s) { (V.cover[s] || []).forEach(function (d) { idx.push([stdShort(s), d.ref, d.title + (d.why ? ' (' + d.why + ')' : ''), { t: d.status, rag: d.status === 'Reported' ? 'G' : d.status === 'Partly' ? 'A' : d.status === 'Not applicable' ? undefined : 'R', center: true }]); }); });
    var av = c.avoid, avRows = (av.items || []).map(function (x) { return [{ t: x.name, b: true }, x.cat, x.baseline || '', x.attr + '%', x.status, x.verify, { t: x.t == null ? '–' : nf(x.t, 1), right: true }]; });
    var rated0 = function (m) { return m && (m.imp || m.fin); }, mat = topicsAll().filter(function (tp) { return rated0((e.mat || {})[tp[0]]); }).map(function (tp) { var m = e.mat[tp[0]], R = ['–', 'Low', 'Medium', 'High', 'Very high']; return { tp: tp, m: m, s: m.imp + m.fin }; }).sort(function (a, z) { return z.s - a.s; });
    var s3scr = (c.s3screen || []).map(function (x) { return [{ t: x.category, b: true }, { t: x.status, rag: x.status === 'Measured' ? 'G' : x.status === 'Excluded' ? undefined : 'A', center: true }, x.tCO2e != null ? { t: nf(x.tCO2e), right: true } : '', x.reason || '']; });
    var asr = c.assurance || {}, asText = asr.level === 'None yet' || !asr.level ? 'None this year' : asr.level + ': ' + (/Completed/.test(asr.status) ? 'provided by ' + asr.provider : String(asr.status || '').toLowerCase().replace(/\(provider to be appointed\)/, '(provider to be appointed)'));
    var contact = [[o.contact, o.contactRole].filter(Boolean).join(', '), webFix(o.contactEmail), o.contactPhone, webFix(o.website)].filter(Boolean).join(' · ');
    return { keyRows: keyRows, keyNote: keyNote, s3scr: s3scr, asText: asText, contact: contact, e: e, c: c, o: o, em: em, ghg: ghg, s3: s3, people: people, gov: gov, idx: idx, av: av, avRows: avRows, mat: mat, std: (e.std || []).map(function (s) { return (SC.std[s] || {}).name || s; }) };
  }
  // statements still to confirm, or text older than the data: DRAFT on every page (the version number stays out of the document)
  var draftMark = function (N) { var n = N && N.toConfirm || 0, k = N && (N.checks || []).length || 0; return n ? ' · DRAFT: ' + n + ' item' + (n === 1 ? '' : 's') + ' to confirm' : k ? ' · DRAFT: ' + k + ' check' + (k === 1 ? '' : 's') + ' open' : stale(N); };
  var stale = function (N) { return N && N.rev != null && V.e && N.rev < V.e.rev ? ' · DRAFT: narrative older than the data' : ''; };
  var dt = function (s) { try { return s ? new Date(s + 'T00:00:00Z').toLocaleDateString('en-AU', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }) : ''; } catch (x) { return s; } };
  var RT = ['–', 'Low', 'Medium', 'High', 'Very high'];
  var refsOf = function (k) { var t = topicsAll().filter(function (x) { return x[0] === k; })[0]; return t ? [t[4], t[5]].filter(Boolean).join(' · ') : ''; };
  function list(L) { return (L || []).map(function (x) { return '- ' + (typeof x === 'string' ? x : Object.values(x).join(': ')); }).join('\n'); }
  // 🇺🇳 the 17 SDGs: the AI's view where it wrote one, and always the reported figure that tracks each goal
  function sdgRows(X, S) {
    var e = X.e, c = X.c, em = X.em, w = e.workforce || {}, r = e.resources || {}, t = e.ethics || {}, cm = e.community || {}, f = function (v, u) { return v == null || v === '' ? '' : nf(v, v < 100 ? 1 : 0) + (u || ''); };
    var M = { 3: [f(w.ltifr) && 'LTIFR ' + f(w.ltifr), w.deaths != null && (nf(w.deaths) + (Number(w.deaths) === 1 ? ' fatality' : ' fatalities'))], 4: [f(w.trainHrs) && f(w.trainHrs) + ' training hours per employee'], 5: [c.soc.womenPct != null && c.soc.womenPct + '% women', c.soc.womenMgmtPct != null && c.soc.womenMgmtPct + '% women in management', w.payGap != null && w.payGap + '% gender pay gap'],
      6: [f(r.waterWd) && f(r.waterWd) + ' m3 water withdrawn'], 7: [r.renewPct != null && r.renewPct + '% renewable energy', em.energy != null && nf(em.energy) + ' MWh energy'], 8: [f(w.fte) && f(w.fte) + ' FTE', w.fte && w.leavers != null && nf(w.leavers / w.fte * 100, 1) + '% turnover'],
      10: [w.payGap != null && w.payGap + '% pay gap'], 11: [f(cm.invest) && 'community investment ' + f(cm.invest)], 12: [r.divertPct != null && r.divertPct + '% waste diverted', f(r.wasteT) && f(r.wasteT) + ' t waste'],
      13: [em.total != null && nf(em.total) + ' tCO2e Scope 1, 2 and 3', c.avoid.total && nf(c.avoid.total) + ' tCO2e avoided'], 16: [t.corruptCases != null && pl(t.corruptCases, 'corruption incident'), t.code && 'code of conduct: ' + t.code], 17: [c.price.creditT && nf(c.price.creditT) + ' tCO2e of credits retired'] };
    var ai = {}; (S.sdgs || []).forEach(function (x) { var n = Number(String(x.sdg || '').replace(/^\D*(\d+).*$/, '$1')); if (n >= 1 && n <= 17) ai[n] = x; });
    var AT = {}; (c.avoid.items || []).forEach(function (x) { AT[x.id] = x.t; });
    (e.avoid || []).forEach(function (x) { var n = Number(String(x.sdg || '').replace(/^\D*(\d+).*$/, '$1')); if (n >= 1 && n <= 17 && x.status === 'Delivered' && AT[x.id] != null) (M[n] = M[n] || []).push(nf(AT[x.id]) + ' tCO2e avoided (' + x.name + ')'); });   // only delivered, measured projects count as a measure
    return (SC.sdgs || []).map(function (g, i) { var n = i + 1, a = ai[n] || {}, met = (M[n] || []).filter(Boolean).join('; ') || a.metric || '';   // today's reported figures first; the AI's only where the data has none
      return { n: n, goal: 'SDG ' + n + ' ' + g, rel: a.relevance || '', text: a.contribution || '', metric: met }; });
  }
  // 🧭 the SDG map: 17 tiles in the document's own colours, each with our own pictogram, shaded by how relevant the goal is to the organisation
  var SDG_ICON = ['M12 3a3 3 0 1 1 0 6 3 3 0 0 1 0-6zM5 21v-3a7 7 0 0 1 14 0v3M9 14h6', 'M12 21V8M12 8c-3 0-5-2-5-5 3 0 5 2 5 5zM12 8c3 0 5-2 5-5-3 0-5 2-5 5zM12 13c-3 0-5-2-5-4 3 0 5 1 5 4zM12 13c3 0 5-2 5-4-3 0-5 1-5 4z',
    'M3 12h4l2-5 3 10 2-5h7', 'M4 5h7v14H4zM13 5h7v14h-7M7 9h1M16 9h1', 'M7 9a2.5 2.5 0 1 0 0-.1M17 9a2.5 2.5 0 1 0 0-.1M3 20c0-3 2-6 4-6s4 3 4 6M13 20c0-3 2-6 4-6s4 3 4 6', 'M12 3s6 7 6 11a6 6 0 0 1-12 0c0-4 6-11 6-11z',
    'M12 7a5 5 0 1 0 0 10 5 5 0 0 0 0-10zM12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.5 1.5M17.5 17.5 19 19M5 19l1.5-1.5M17.5 6.5 19 5', 'M4 20V14M10 20V10M16 20V6M3 9l6-4 5 3 7-5', 'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M5 19l2-2M17 7l2-2',
    'M5 9h14M5 15h14M8 6l-3 3 3 3M16 12l3 3-3 3', 'M3 21V11l5-3v13M8 21V5l8 4v12M16 21V12l5 2v7M11 10h2M11 14h2', 'M7 8a4 4 0 1 0 0 8c3 0 7-8 10-8a4 4 0 1 1 0 8c-3 0-7-8-10-8z', 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18',
    'M2 9c3-2 5-2 8 0s5 2 8 0M2 15c3-2 5-2 8 0s5 2 8 0M18 12c2-2 4-2 4 0s-2 2-4 0z', 'M12 2 5 12h4l-3 5h12l-3-5h4zM12 17v5', 'M12 4v16M6 20h12M4 8h16M4 8l-2 6h6zM20 8l-2 6h6M12 4l1-1', 'M8 8a5 5 0 1 0 0 8M16 8a5 5 0 1 1 0 8M8 12h8'];
  // 🇺🇳 the UN SDG icons (assets/sdg/sdg-01.png … sdg-17.png), loaded once before a document is made
  var SDGI = null, SDGJ = {};
  // one goal's icon as a small JPEG, for a table cell (none until the icons have loaded)
  function sdgIcon(n) { if (!SDGI || DL !== 'en') return undefined; if (SDGJ[n]) return SDGJ[n]; var cv = document.createElement('canvas'); cv.width = cv.height = 128; cv.getContext('2d').drawImage(SDGI[n - 1], 0, 0, 128, 128); return (SDGJ[n] = cv.toDataURL('image/jpeg', 0.9)); }
  function loadSdg() { if (SDGI) return loadWheel().then(function () { return SDGI; });   /* the wheel is tried again if it failed before */ return Promise.all(Array.from({ length: 17 }, function (x, i) { return new Promise(function (res) { var im = new Image(); im.onload = function () { res(im); }; im.onerror = function () { res(null); }; im.src = '/assets/sdg/sdg-' + ('0' + (i + 1)).slice(-2) + '.png?v=3'; }); }).concat([loadWheel()]))
    .then(function (L) { L = L.slice(0, 17); if (L.every(Boolean)) SDGI = L; return SDGI; }); }
  // 🎡 the 17 goals as one wheel, the picture that opens the SDG chapter of the report (assets/sdg/sdg-wheel.jpg)
  var SDGW = null, SDGWI = null;   // SDGWI: the wheel picture itself, also drawn in the free 18th cell of the SDG map
  function loadWheel() { if (SDGW) return Promise.resolve(SDGW); return new Promise(function (res) { var im = new Image(); im.onload = function () { SDGWI = im; var cv = document.createElement('canvas'); cv.width = cv.height = 1400; cv.getContext('2d').drawImage(im, 0, 0, 1400, 1400); SDGW = { t: 'image', title: 'The 17 UN Sustainable Development Goals', url: cv.toDataURL('image/png'), iw: 1400, ih: 1400, maxH: 110, bare: true }; res(SDGW); }; im.onerror = function () { res(null); }; im.src = '/assets/sdg/sdg-wheel.png?v=2'; }); }   /* transparent PNG and no frame: it sits on the page colour of any style */
  // the icons of the goals a chapter contributes to, in a row
  function sdgStrip(goals, title) {
    if (!SDGI || DL !== 'en' || !goals || !goals.length) return null; var n = goals.length, s0 = 256, gap = 22, W = n * s0 + (n - 1) * gap, H = s0, cv = document.createElement('canvas'); cv.width = W; cv.height = H; var g = cv.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, W, H);
    goals.forEach(function (k, i) { g.drawImage(SDGI[k - 1], i * (s0 + gap), 0, s0, s0); });
    return { t: 'image', title: title || 'Sustainable Development Goals this section contributes to', url: cv.toDataURL('image/jpeg', 0.92), iw: W, ih: H, maxH: 20 };
  }
  // the official icons, shaded by relevance (a goal not material or not assessed is shown pale)
  function sdgMapIcons(rows, small) {
    var cols = 6, s0 = 256, band = small ? 46 : 56, gap = 20, W = cols * s0 + (cols - 1) * gap, H = 3 * (s0 + band) + 2 * gap, cv = document.createElement('canvas'); cv.width = W; cv.height = H; var g = cv.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, W, H);
    var lvl = function (r) { return /high/i.test(r.rel) ? 3 : /med/i.test(r.rel) ? 2 : /low/i.test(r.rel) ? 1 : /not/i.test(r.rel) ? 0 : r.metric ? 2 : -1; }, LB = { 3: 'High', 2: 'Medium', 1: 'Low', 0: 'Not applicable in this report', '-1': 'Not applicable in this report' };
    rows.forEach(function (r, i) { var x = (i % cols) * (s0 + gap), y = Math.floor(i / cols) * (s0 + band + gap), L = lvl(r), on = L >= 2 || (L === -1 && false);
      g.drawImage(SDGI[r.n - 1], x, y, s0, s0); if (L < 2) { g.fillStyle = 'rgba(255,255,255,' + (L === 1 ? 0.45 : 0.72) + ')'; g.fillRect(x, y, s0, s0); }
      g.fillStyle = L >= 2 ? '#0F172A' : '#64748B'; g.textAlign = 'center'; var lb = L === 2 && !r.rel ? 'Measured' : LB[L], fz = small ? 24 : 28; g.font = '600 ' + fz + 'px Poppins, Arial, sans-serif'; while (fz > 14 && g.measureText(lb).width > s0 - 6) { fz--; g.font = '600 ' + fz + 'px Poppins, Arial, sans-serif'; } g.fillText(lb, x + s0 / 2, y + s0 + band - 16); });   // shrunk to fit the tile
    if (SDGWI) g.drawImage(SDGWI, 5 * (s0 + gap), 2 * (s0 + band + gap) + band / 2, s0, s0);   // the 18th cell: the SDG wheel
    return { t: 'image', title: 'The 17 Sustainable Development Goals: how they relate to us', url: cv.toDataURL('image/jpeg', 0.92), iw: W, ih: H };
  }
  function sdgMap(rows, theme, small) {
    if (SDGI && DL === 'en') return sdgMapIcons(rows, small);   // the UN's own icons carry English words: in another language the tiles are drawn, with the goal's name in that language
    var T0 = ((M.studio && M.studio.themes && M.studio.themes()) || []).filter(function (t) { return t.id === theme; })[0] || { ink: '#0C3A2C', accent: '#4CA860', light: '#A8DC7C', paper: '#F0F7F1' };
    var cols = 6, tw = 300, th = small ? 150 : 200, gap = 14, W = cols * tw + (cols - 1) * gap, H = 3 * th + 2 * gap, cv = document.createElement('canvas'); cv.width = W; cv.height = H; var g = cv.getContext('2d');
    g.fillStyle = '#ffffff'; g.fillRect(0, 0, W, H);
    var lvl = function (r) { return /high/i.test(r.rel) ? 3 : /med/i.test(r.rel) ? 2 : /low/i.test(r.rel) ? 1 : /not/i.test(r.rel) ? 0 : r.metric ? 2 : -1; };   // -1: not applicable in this report
    var bgc = [T0.paper, T0.light, T0.accent, T0.ink], fgc = [T0.ink, T0.ink, '#ffffff', '#ffffff'];
    var rr = function (x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); };
    rows.concat([{ legend: true }]).forEach(function (r, i) {
      var x = (i % cols) * (tw + gap), y = Math.floor(i / cols) * (th + gap);
      if (r.legend) { g.fillStyle = T0.ink; g.font = '600 26px Poppins, Arial, sans-serif'; g.fillText('How relevant', x + 16, y + 40); [['High', 3], ['Medium, or measured', 2], ['Low', 1], ['Not applicable in this report', -1]].forEach(function (k, j) { rr(x + 16, y + 52 + j * (small ? 19 : 28), 20, 20, 5); g.fillStyle = k[1] < 0 ? '#ffffff' : bgc[k[1]]; g.fill(); g.strokeStyle = T0.ink; g.lineWidth = 1; if (k[1] < 0) g.setLineDash([4, 3]); g.stroke(); g.setLineDash([]); g.fillStyle = T0.ink; g.font = '20px Poppins, Arial, sans-serif'; g.fillText(k[0], x + 46, y + 69 + j * (small ? 19 : 28)); }); return; }
      var L = lvl(r), un = L < 0; if (un) L = 0; rr(x, y, tw, th, 14); g.fillStyle = un ? '#ffffff' : bgc[L]; g.fill(); if (L === 0) { g.strokeStyle = T0.light; g.lineWidth = 2; if (un) g.setLineDash([10, 7]); g.stroke(); g.setLineDash([]); }
      g.fillStyle = fgc[L]; g.font = '700 54px Poppins, Arial, sans-serif'; g.fillText(String(r.n), x + 16, y + 60);
      g.save(); g.translate(x + tw - 16 - (small ? 64 : 84), y + 14); g.scale(small ? 64 / 24 : 84 / 24, small ? 64 / 24 : 84 / 24); g.strokeStyle = fgc[L]; g.lineWidth = 1.6; g.lineCap = 'round'; g.lineJoin = 'round'; g.stroke(new Path2D(SDG_ICON[r.n - 1])); g.restore();
      g.font = '600 ' + (small ? 21 : 23) + 'px Poppins, Arial, sans-serif'; var nm0 = TRL(SC.sdgs[r.n - 1] || ''), words = /\s/.test(nm0) ? nm0.split(' ') : (nm0.match(/.{1,6}/gu) || ['']), line = '', ly = y + (small ? 104 : 124);
      var sp = /\s/.test(nm0) ? ' ' : ''; words.forEach(function (w0) { var t2 = line ? line + sp + w0 : w0; if (g.measureText(t2).width > tw - 32) { g.fillText(line, x + 16, ly); ly += small ? 25 : 28; line = w0; } else line = t2; }); g.fillText(line, x + 16, ly);
    });
    return { t: 'image', title: 'The 17 Sustainable Development Goals: how they relate to us', url: cv.toDataURL('image/jpeg', 0.92), iw: W, ih: H };
  }
  function sdgTable(rows, nl, small) {
    var rg = function (v) { return /high/i.test(v) ? 'G' : /med/i.test(v) ? 'A' : undefined; };
    return { t: 'table', title: small ? null : 'The 17 Sustainable Development Goals', head: small ? ['Goal', 'Our contribution', 'Measure'] : ['Goal', 'Relevance', 'Our contribution', 'Measure'],
      rows: rows.map(function (x) { var g0 = { t: x.goal, b: true, img: sdgIcon(x.n), imgH: small ? 11 : 13 }; return small ? [g0, x.text || '', x.metric || ''] : [g0, { t: x.rel || '–', center: true, rag: rg(x.rel) }, x.text || '', x.metric || '']; }), widths: small ? [1.9, 3.1, 1.6] : [1.9, 0.8, 3.1, 1.5], size: 7.2, noTr: nl,
      note: 'The UN Sustainable Development Goals (2030 Agenda). Relevance and contribution are the organisation\'s own assessment; measures are the figures reported in this document.' };
  }
  // 📛 file names: "Coral Sky Airways ESG Report 2026 (English)", "Coral Sky Airways Sustainability Statement 2026 (English)"
  function docName(o, kind, lang) {
    var L = (window.ChampI18n && window.ChampI18n.langs) || [], code = lang || 'en', nm = (L.filter(function (x) { return x[0] === code; })[0] || [code, code === 'en' ? 'English' : code])[1], yr = (String(o.year || '').match(/(19|20)\d{2}/) || [''])[0];
    return ([o.name || 'Organisation', kind, yr].filter(Boolean).join(' ') + ' (' + nm + ')').replace(/[\\/:*?"<>|]+/g, '').slice(0, 120);
  }
  // 📜 the policies in place: an achievement, shown first as figures and a chart, then by area, then the register (status, version, approval, review)
  function polChapter(kind, X, ch, lim) { var P = POLX[X.e.id]; if (!P || !P.rows) return null;
    var R = P.rows, inP = R.filter(function (x) { return x.state === 'approved' || x.state === 'inplace'; }), dev = R.filter(function (x) { return x.state === 'developing' || x.state === 'partly'; });
    if (!inP.length && !dev.length) return null;
    var AN = P.areaNames || {}, AR = ['G', 'S', 'E', 'T'], mo = function (d) { return /^\d{4}-\d{2}/.test(d || '') ? ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][+d.slice(5, 7) - 1] + ' ' + d.slice(0, 4) : ''; };
    var ST = { approved: ['Approved by the board', 'G'], inplace: ['In place', 'G'], partly: ['Partly in place', 'A'], developing: ['Being developed', 'A'] }, nm = X.o.name || 'We';
    var reviewed = inP.filter(function (x) { return x.reviewOn; }).length;
    var intro = 'Our policies turn our commitments into clear rules for everyone who works for and with us. ' + inP.length + ' polic' + (inP.length === 1 ? 'y is' : 'ies are') + ' in place across ' + P.areas + ' of the four areas below' +
      (P.approved ? ', ' + P.approved + ' of them approved by the board' : '') + '. ' + (P.expected ? 'Of the ' + P.expected + ' policies expected of an organisation of our type and size, ' + P.expectedMet + ' ' + (P.expectedMet === 1 ? 'is' : 'are') + ' in place. ' : '') +
      (P.iso ? P.iso + ' follow' + (P.iso === 1 ? 's' : '') + ' an international ISO management system standard. ' : '') + (reviewed ? 'Each approved policy has an owner and a date for its next review.' : '');
    var stats = [{ v: String(inP.length), l: 'policies in place' }, P.expected ? { v: P.expectedMet + '/' + P.expected, l: 'expected for our size and sector' } : null, P.approved ? { v: String(P.approved), l: 'approved by the board' } : { v: P.areas + '/4', l: 'areas covered' }, P.iso ? { v: String(P.iso), l: 'aligned with ISO standards' } : null].filter(Boolean);
    var donut = inP.length >= 3 && lim < 2 ? { t: 'chart', kind: 'donut', title: 'Policies in place, by area', data: { items: AR.map(function (a) { var k = inP.filter(function (x) { return x.area === a; }).length; return { l: AN[a] || a, v: k, t: String(k) }; }).filter(function (i) { return i.v; }), center: String(inP.length), centerLabel: 'policies' }, maxH: 58 } : null;
    var cards = lim < 2 ? { t: 'cards', cols: 2, items: AR.map(function (a) { var L = inP.filter(function (x) { return x.area === a; }); if (!L.length) return null; return { title: AN[a] || a, tag: L.length + ' in place', text: L.map(function (x) { return '• ' + x.title + (x.std ? ' (' + x.std + ')' : ''); }).join('\n') }; }).filter(Boolean) } : null;
    var rows = inP.concat(dev).map(function (x) { var s0 = ST[x.state]; return [{ t: x.title, b: true }, AN[x.area] || '', { t: s0[0], rag: s0[1] }, x.version ? 'v' + x.version : '', mo(x.approvedOn), mo(x.reviewOn), x.std || '']; });
    var tbl = { t: 'table', title: 'Our policy register', head: ['Policy', 'Area', 'Status', 'Version', 'Approved', 'Next review', 'Standard'], rows: rows, widths: [2.6, 1.6, 1.3, 0.6, 0.8, 0.8, 0.9], size: 7 };
    var devTxt = dev.length ? { t: 'callout', title: 'Being developed', text: dev.map(function (x) { return x.title; }).join(', ') + (dev.length === 1 ? ' is' : ' are') + ' being developed and will be reported here once approved.' } : null;
    if (kind === 'report') return ch('Our policy framework', 'Policies', [{ t: 'p', text: intro }, { t: 'stats', items: stats }, donut, cards, tbl, devTxt], 'The policies that guide how we work');
    // the statement (up to 15 pages): its own short chapter, the figures and a compact register
    return ch('Policies in place', 'Policies', [{ t: 'p', text: intro }, { t: 'stats', items: stats }, { t: 'table', head: ['Policy', 'Area', 'Status', 'Approved'], rows: rows.map(function (r) { return [r[0], r[1], r[2], r[4]]; }), widths: [2.8, 1.8, 1.4, 0.9], size: 7.2 }, devTxt]);
  }
  function statementDoc(N, lang, lim) {
    var X = F(), S = (N && N.sections) || {}, nl = N && N.lang === lang, n = 0, today = new Date().toISOString().slice(0, 10);
    var T = function (text, fb) { var v = text || fb; return v ? mdTables(v, !!text && nl) : null; };
    var ch = function (title, kicker, blocks) { return { no: ++n, title: title, kicker: kicker, blocks: [].concat.apply([], blocks.filter(Boolean)) }; };
    var miss = 'Write the narrative with ✨ AI in the Statement tab, or type it in the Word file.';
    var C = [
      ch('Message from leadership', 'Our commitment', [T(SIGN[V.e.id] ? noSign(S.leadership_message) : S.leadership_message, miss), SIGN[V.e.id] || null]),
      ch('About this statement', 'Basis of preparation', [T(S.basis_of_preparation), { t: 'kv', rows: [['Organisation', X.o.name || ''], ['Reporting period', X.o.from && X.o.to ? dt(X.o.from) + ' to ' + dt(X.o.to) : X.o.year || ''], ['Boundary', (X.o.boundary || '') + (X.o.entities ? ': ' + X.o.entities : '')], ['Standards', X.std.join('; ') || 'Not chosen yet'], ['Assurance', X.asText], ['Contact', X.contact || '[to confirm: contact for this statement]']] }]),
      ch('Governance and strategy', 'How we manage sustainability', [T(S.governance), govTable(X.e), T(S.strategy)]),
      ch('Material topics', 'What matters most', [T(S.materiality), (S.material_topics || []).length ? { t: 'table', head: ['Topic', 'Pillar', 'Why it matters'], rows: S.material_topics.map(function (x) { return [{ t: x.topic, b: true }, { t: x.pillar, center: true }, x.why]; }), widths: [2, 0.6, 4], noTr: nl }
        : X.mat.length ? { t: 'table', head: ['Topic', 'Impact', 'Financial'], rows: X.mat.slice(0, 10).map(function (m) { return [{ t: m.tp[1], b: true }, RT[m.m.imp], RT[m.m.fin]]; }), widths: [3, 1, 1] } : null]),
      (function () { var R0 = sdgRows(X, S), top = (S.sdgs || []).length ? R0.filter(function (x) { return x.text; }) : R0.filter(function (x) { return x.metric; }).slice(0, 6);
        return ch('Contribution to the UN Sustainable Development Goals', 'SDGs', [lim < 1 ? sdgMap(R0, THEME, true) : null, top.length ? sdgTable(top, nl, true) : T(null, 'No goal is linked to the data yet: write the narrative with ✨ AI, or add data.')]); })(),
      ch('Environment and climate', 'Planet', [{ t: 'stats', items: [{ v: nf(X.em.total), l: 'tCO2e Scope 1, 2 and 3' }, { v: nf(X.em.s1t), l: 'Scope 1' }, { v: nf(X.em.s2loc), l: 'Scope 2 (location)' }, { v: nf(X.em.s3t), l: 'Scope 3' }] }, X.keyRows.length ? { t: 'table', title: 'Emissions at a glance (tCO2e)', head: ['Measure', 'This year', 'vs base year'], rows: X.keyRows, widths: [3, 1, 1], note: X.keyNote } : null, T(S.environment),
        lim < 1 ? { t: 'chart', kind: 'bar', title: 'Emissions by scope (tCO2e)', data: { items: [['Scope 1', X.em.s1t], ['Scope 2', X.em.s2loc], ['Scope 3', X.em.s3t]].filter(function (x) { return x[1] != null; }).map(function (x) { return { l: x[0], v: x[1], t: nf(x[1]) }; }) }, maxH: 42 } : null, T(S.climate), scenBlocks(false)]),
      ch('Social', 'People', [T(S.social), { t: 'table', head: ['Measure', 'This year'], rows: X.people.slice(0, lim < 2 ? 12 : 7), widths: [3, 2] }]),
      ch('Governance performance', 'Integrity', [T(S.governance_performance), lim < 2 ? { t: 'table', head: ['Measure', 'This year'], rows: X.gov, widths: [3, 2] } : null]),
      polChapter('statement', X, ch, lim),
      ch('Avoided emissions', 'Beyond our footprint', [T(S.avoided, X.av.total ? null : 'No avoided emissions recorded for this year.'), X.av.total ? { t: 'stats', items: [{ v: nf(X.av.total), l: 'tCO2e avoided' }, { v: nf(X.av.delivered), l: 'from delivered projects' }, { v: nf(X.av.credits), l: 'tCO2e of credits retired' }] } : null,
        { t: 'callout', title: 'Reported separately', text: 'Avoided emissions are reported beside the Scope 1, 2 and 3 inventory and are not subtracted from it, in line with the WBCSD Guidance on Avoided Emissions and the GHG Protocol.' }]),
      ch('Targets and outlook', 'Next', [(S.targets || []).length ? { t: 'table', head: ['Target', 'Baseline', 'Status'], rows: S.targets.map(function (x) { return [{ t: x.target, b: true }, x.baseline, { t: x.status, center: true, rag: /track|achieved/i.test(x.status) ? 'G' : /watch/i.test(x.status) ? 'A' : undefined }]; }), widths: [3, 2, 1], noTr: nl } : null, T(S.outlook)]),
      (function () { var K = conclusionOf(X, S); return ch('Conclusion', 'Conclusion', [T(S.conclusion, K.conclusion), { t: 'callout', title: 'Looking Ahead', text: K.ahead, big: true, noTr: !!S.looking_ahead && nl }]); })(),
      ch('Content index', 'Standards', [lim < 2 && X.idx.length ? { t: 'table', head: ['Standard', 'Reference', 'Disclosure', 'Status'], rows: X.idx, widths: [0.9, 1.1, 3.4, 0.9], size: 7 } : { t: 'table', head: ['Standard', 'Coverage'], rows: (X.e.std || []).map(function (s) { return [(SC.std[s] || {}).name || s, { t: (X.c.coverage[s] || 0) + '%', right: true }]; }), widths: [4, 1] }])
    ];
    return { lang: lang, srcLang: (N && N.lang) || 'en', flow: true, cover: 'band', kicker: 'Sustainability Statement', title: X.o.name || 'Sustainability Statement', subtitle: dt(today), year: X.o.year || '', short: 'Sustainability Statement',   // the cover carries the issue date (DD Month YYYY)
      headRight: [draftMark(N).replace(/^ · /, '')], footer: 'Sustainability Statement · ' + (X.o.name || '').slice(0, 70),
      stats: [{ v: nf(X.em.s12), l: 'tCO2e Scope 1 and 2 (location-based)' }, { v: nf(X.em.total), l: 'tCO2e Scope 1, 2 and 3' }, { v: X.c.soc.womenPct != null ? X.c.soc.womenPct + '%' : '–', l: 'Women in workforce' }, { v: X.c.readiness + '%', l: 'Report readiness' }],
      chapters: C.filter(Boolean), fileBase: docName(X.o, 'Sustainability Statement', lang) };
  }
  function reportDoc(N, lang, lim) {
    lim = lim || 0;   // 📏 the report keeps to 100 pages: each level is a little tighter (see run() in the export)
    var X = F(), S = (N && N.sections) || {}, nl = N && N.lang === lang, n = 0, today = new Date().toISOString().slice(0, 10), em = X.em, c = X.c;
    var T = function (text, fb) { var v = text || fb; return v ? mdTables(v, !!text && nl) : null; };
    var miss = 'This section is written by ✨ AI in the ESG report tab.';
    var ch = function (title, kicker, blocks, blurb) { return { no: ++n, title: title, kicker: kicker, blurb: blurb, blocks: [].concat.apply([], blocks.filter(Boolean)) }; };
    var part = function (no, title, blurb, list2) { return { divider: true, part: 'Part ' + no, partNo: no, title: title, blurb: blurb, list: list2 }; };
    var tbl = function (k, head, cols, widths, title) { var L = S[k] || []; return L.length ? { t: 'table', title: title, head: head, rows: L.map(function (x) { return cols.map(function (col, i) { var v = x[col] || ''; if (col === 'status' && String(v).length <= 24) v = String(v).replace(/ /g, '\u00a0');   /* "In place" on one line */ return i === 0 ? { t: v, b: true } : v; }); }), widths: widths, noTr: nl } : null; };
    var nn = function () { return ('0' + (n + 1)).slice(-2); };
    var D = { lang: lang, srcLang: (N && N.lang) || 'en', toc: true, kicker: 'ESG report', title: X.o.name || 'ESG report', short: 'ESG report', subtitle: (X.o.year ? X.o.year + ' · ' : '') + 'Environmental, social and governance report', coverNote: 'Prepared with GKH Project Champ · ' + dt(today),
      headRight: [draftMark(N).replace(/^ · /, '')], footer: 'ESG report ' + (X.o.year || '') + ' · ' + (X.o.name || '').slice(0, 70),
      meta: [['Organisation', X.o.name || ''], ['Reporting period', X.o.from && X.o.to ? dt(X.o.from) + ' to ' + dt(X.o.to) : X.o.year || ''], ['Industry', X.o.industry || ''], ['Boundary', X.o.boundary || ''], ['Assurance', X.asText], ['Standards', (X.e.std || []).map(stdShort).join(', ')]],
      stats: [{ v: nf(em.s12), l: 'tCO2e Scope 1 and 2 (location-based)' }, { v: nf(em.total), l: 'tCO2e Scope 1, 2 and 3' }, { v: c.soc.womenPct != null ? c.soc.womenPct + '%' : '–', l: 'Women in the workforce' }, { v: (X.e.workforce || {}).ltifr != null ? String(X.e.workforce.ltifr) : '–', l: 'Lost time injury frequency rate' }], chapters: [],
      fileBase: docName(X.o, 'ESG Report', lang) };
    var C = D.chapters;
    C.push(part(1, 'Introduction and strategy', 'Who we are, how this report is prepared, what matters most and where we are heading.', [['01', 'Message from the CEO'], ['02', 'About this report'], ['03', 'Our organisation'], ['04', 'Sustainability strategy'], ['05', 'Stakeholder engagement'], ['06', 'Materiality']]));
    C.push(ch('Message from the CEO', 'Leadership', [T(SIGN[V.e.id] ? noSign(S.ceo_message) : S.ceo_message, miss), SIGN[V.e.id] || null], 'Our year in sustainability'));
    C.push(ch('About this report', 'Basis of preparation', [T(S.about_report, miss), { t: 'kv', title: 'Reporting basis', rows: D.meta.concat(((V.calc || {}).size || {}).sme ? [['Reporting pathway', V.calc.size.label + ' company: ' + V.calc.size.pathway]] : []).concat([['Factor set', em.setLabel], ['Scoring method', c.method], ['Contact', X.contact || '[to confirm: contact for this report]']]) }], 'Period, boundary, standards and assurance'));
    C.push(ch('Our organisation', 'Profile', [T(S.organisation_profile, X.o.about || miss)], 'What we do and where'));
    C.push(ch('Sustainability strategy', 'Strategy', [T(S.strategy, miss)], 'Our pillars and priorities'));
    var SR = sdgRows(X, S), hi = SR.filter(function (x) { return /high/i.test(x.rel); });
    C.push(ch('UN Sustainable Development Goals', 'SDGs', [SDGW, T(S.sdg_overview, miss), sdgMap(SR, THEME, false), hi.length ? { t: 'cards', cols: 3, items: hi.slice(0, 6).map(function (x) { return { title: x.goal, text: x.text, tag: 'High relevance' }; }), noTr: nl } : null, sdgTable(SR, nl, false)], 'How we contribute to the 17 goals of the 2030 Agenda'));
    C.push(ch('Stakeholder engagement', 'Stakeholders', [T(S.stakeholder_engagement, miss), tbl('stakeholders', ['Stakeholder group', 'What they care about', 'How we engage', 'How often'], ['group', 'concerns', 'how_engaged', 'frequency'], [1.4, 2.4, 2.2, 1])], 'Who we listen to'));
    C.push(ch('Materiality', 'What matters', [T(S.materiality, miss), tbl('material_topics', ['Topic', 'Pillar', 'Impact', 'Financial', 'Why it matters'], ['topic', 'pillar', 'impact', 'financial', 'why'], [2, 0.6, 0.8, 0.8, 3.4]) || (X.mat.length ? { t: 'table', head: ['Topic', 'Pillar', 'Impact', 'Financial', 'GRI · ESRS'], rows: X.mat.map(function (m) { return [{ t: m.tp[1], b: true }, m.tp[2], RT[m.m.imp], RT[m.m.fin], refsOf(m.tp[0])]; }), widths: [2.6, 0.6, 0.9, 0.9, 1.6] } : null)], 'Double materiality: impact and financial'));
    if (X.mat.length) (function () { var H = ['Topic', 'Kind', 'Horizon', 'Raised by', 'Our response', 'GRI · ESRS'], W = [1.6, 1.3, 0.8, 1.2, 2.4, 1.1], R = X.mat.map(function (m) { return [{ t: m.tp[1], b: true }, (m.m.kind || []).join('; '), (m.m.horizon || '').replace(/ \(.*\)$/, ''), m.m.who || '', m.m.action || m.m.note || '', refsOf(m.tp[0])]; });
      var keep = H.map(function (h, i) { return i === 0 || R.some(function (r) { return String(r[i] || '').trim(); }); });   // an empty column is left out, not printed blank
      if (keep.filter(Boolean).length > 2) C[C.length - 1].blocks.push({ t: 'table', title: 'Material topics: impacts, risks and opportunities', head: H.filter(function (h, i) { return keep[i]; }), rows: R.map(function (r) { return r.filter(function (x, i) { return keep[i]; }); }), widths: W.filter(function (w, i) { return keep[i]; }), size: 7.2 }); })();
    C.push(part(2, 'Governance', 'How the organisation is directed and controlled, and how sustainability is overseen.', [['07', 'Governance of sustainability'], ['08', 'Ethics and integrity'], ['09', 'Risk management'], ['10', 'Cyber, privacy, tax and remuneration']]));
    C.push(ch('Governance of sustainability', 'Oversight', [T(S.governance_structure, miss), T(S.board_oversight), T(S.sustainability_committee), tbl('roles', ['Role', 'Responsibilities'], ['role', 'responsibilities'], [1.4, 4], 'Roles and responsibilities'), { t: 'table', title: 'Board and governance measures', head: ['Measure', 'This year'], rows: X.gov.slice(0, 5), widths: [3, 2] }, T(S.governance_code), govTable(X.e)], 'Board, committees and roles'));
    C.push(ch('Ethics and integrity', 'Conduct', [T(S.ethics_conduct, miss), T(S.anti_corruption), T(S.whistleblowing), tbl('policies', ['Policy', 'What it covers', 'Status'], ['policy', 'covers', 'status'], [2.3, 2.9, 1.2], 'Policies')], 'Code of conduct, anti-corruption and speaking up'));
    (function () { var pc = polChapter('report', X, ch, lim); if (pc) C.push(pc); })();   // 📜 the policies in place, right after ethics
    C.push(ch('Risk management', 'Risk', [T(S.risk_management, miss)], 'How sustainability and climate risks are managed'));
    C.push(ch('Cyber, privacy, tax and remuneration', 'Responsible business', [T(S.cyber_privacy, miss), T(S.tax_transparency), T(S.remuneration)], 'Protecting data, paying fair tax, rewarding performance'));
    C.push(part(3, 'Climate', 'Climate-related disclosures under ' + ((X.e.std || []).indexOf('AASB_S2') >= 0 ? 'AASB S2' : 'IFRS S2') + ', which build in the TCFD recommendations.', [['11', 'Climate governance and strategy'], ['12', 'Risks and opportunities'], ['13', 'Scenario analysis and resilience'], ['14', 'Metrics, targets and transition plan']]));
    C.push(ch('Climate governance and strategy', 'Climate', [T(S.climate_governance, miss), T(S.climate_strategy)], 'Who oversees climate, and how it shapes the strategy'));
    var cr = S.climate_risks || [], hv = { High: 4, Medium: 3, Low: 2 }, cells = {}; cr.forEach(function (x) { var k = (hv[x.likelihood] || 3) + 'x' + (hv[x.impact] || 3); cells[k] = (cells[k] || 0) + 1; });
    C.push(ch('Risks and opportunities', 'Climate', [cr.length ? { t: 'chart', kind: 'heat', title: 'Climate risk heat map (likelihood × impact)', data: { cells: cells }, maxH: 66 } : null,
      tbl('climate_risks', ['Risk', 'Type', 'Horizon', 'Likelihood', 'Impact', 'Response'], ['risk', 'type', 'horizon', 'likelihood', 'impact', 'response'], [2.4, 1.3, 0.8, 0.8, 0.8, 2.6], 'Climate-related risks'),
      tbl('opportunities', ['Opportunity', 'Horizon', 'Financial effect', 'Action'], ['opportunity', 'horizon', 'financial_effect', 'action'], [2.2, 0.8, 2, 2.4], 'Climate-related opportunities')], 'Physical and transition risks, and the opportunities'));
    C.push(ch('Scenario analysis and resilience', 'Climate', [T(S.scenario_analysis, miss), scenBlocks(true), T(S.resilience), T(S.climate_risk_management)], 'How the business fares under different warming pathways'));
    C.push(ch('Metrics, targets and transition plan', 'Climate', [{ t: 'stats', items: [{ v: nf(em.s1t), l: 'Scope 1 tCO2e' }, { v: nf(em.s2loc), l: 'Scope 2 tCO2e' }, { v: nf(em.s3t), l: 'Scope 3 tCO2e' }, { v: em.intensity != null ? nf(em.intensity, 1) : '–', l: 'tCO2e per $M revenue (Scope 1 and 2)' }] }, T(S.metrics_targets, miss), T(S.transition_plan),
      tbl('transition_actions', ['Action', 'Timing', 'Emissions effect', 'Status'], ['action', 'timing', 'emissions_effect', 'status'], [2.6, 1, 1.8, 0.9], 'Transition actions')], 'What we measure, what we aim for and how we get there'));
    C.push(part(4, 'Environment', 'Our environmental footprint and what we do about it.', [['15', 'Greenhouse gas emissions'], ['16', 'Energy'], ['17', 'Water and waste'], ['18', 'Biodiversity and compliance'], ['19', 'Avoided emissions and carbon credits']]));
    C.push(ch('Greenhouse gas emissions', 'Emissions', [T(S.ghg_methodology, miss), { t: 'chart', kind: 'bar', title: 'Emissions by scope (tCO2e)', data: { items: [['Scope 1', em.s1t], ['Scope 2 (location)', em.s2loc], ['Scope 2 (market)', em.s2mkt], ['Scope 3', em.s3t]].filter(function (x) { return x[1] != null; }).map(function (x) { return { l: x[0], v: x[1], t: nf(x[1]) }; }) }, maxH: 52 },
      X.keyRows.length ? { t: 'table', title: 'Emissions at a glance (tCO2e)', head: ['Measure', 'This year', 'vs base year'], rows: X.keyRows, widths: [3, 1, 1], note: X.keyNote } : null,
      X.ghg.length ? { t: 'table', title: 'Scope 1 and 2 inventory', head: ['Scope', 'Source', 'Activity', 'Unit', 'Factor (kgCO2e/unit)', 'tCO2e'], rows: X.ghg, widths: [0.8, 2, 1.2, 0.6, 1.3, 1] } : null, T(S.emissions_performance),
      X.s3.length ? { t: 'chart', kind: 'donut', title: 'Scope 3 by category', data: { items: Object.keys(em.s3).filter(function (k) { return em.s3[k]; }).map(function (k) { return { l: ({ capex: 'Capital goods', fuelEnergy: 'Fuel and energy upstream', purch: 'Purchased goods', freight: 'Freight', landfill: 'Landfill', recycled: 'Recycling', air: 'Flights', car: 'Car travel', hotel: 'Hotels', commute: 'Commuting', water: 'Water' })[k] || k, v: em.s3[k], t: nf(em.s3[k]) }; }), center: nf(em.s3t), centerLabel: 'tCO2e' }, maxH: 64 } : null,
      X.s3.length ? { t: 'table', title: 'Scope 3 by category', head: ['Category', 'tCO2e'], rows: X.s3, widths: [4, 1] } : null, T(S.scope3),
      X.s3scr.length ? { t: 'table', title: 'Scope 3 screening: all 15 categories', head: ['Category', 'Status', 'tCO2e', 'Reason when not measured'], rows: X.s3scr, widths: [2.4, 0.9, 0.8, 3], size: 7.2 } : null], 'Scope 1, 2 and 3, the method and the trend'));
    var rs = X.e.resources || {};
    C.push(ch('Energy', 'Energy', [{ t: 'stats', items: [{ v: em.energy != null ? nf(em.energy) : '–', l: 'MWh of energy used' }, { v: rs.renewPct != null ? rs.renewPct + '%' : '–', l: 'Renewable share' }, { v: nf((X.e.carbon || {}).elec), l: 'MWh of electricity' }] }, T(S.energy, miss)], 'How much energy we use, and how clean it is'));
    C.push(ch('Water and waste', 'Resources', [{ t: 'stats', items: [{ v: rs.waterWd != null ? nf(rs.waterWd) : '–', l: 'm3 of water withdrawn' }, { v: rs.wasteT != null ? nf(rs.wasteT) : '–', l: 'tonnes of waste' }, { v: rs.divertPct != null ? rs.divertPct + '%' : '–', l: 'Diverted from landfill' }] }, T(S.water, miss), T(S.waste)], 'Water use and circularity'));
    C.push(ch('Biodiversity and compliance', 'Nature', [T(S.biodiversity, miss), T(S.environmental_compliance), tbl('env_initiatives', ['Initiative', 'Outcome', 'Next'], ['initiative', 'outcome', 'next'], [2, 2.6, 2], 'Environmental initiatives')], 'Nature, compliance and initiatives'));
    C.push(ch('Avoided emissions and carbon credits', 'Beyond our footprint', [{ t: 'stats', items: [{ v: nf(c.avoid.total), l: 'tCO2e avoided' }, { v: nf(c.avoid.delivered), l: 'from delivered projects' }, { v: nf(c.avoid.verified), l: 'third-party verified' }, { v: nf(c.avoid.credits), l: 'tCO2e of credits retired' }] }, T(S.avoided_emissions, c.avoid.total ? miss : 'No avoided emissions were recorded for this year.'),
      X.avRows.length ? { t: 'table', title: 'Avoided emissions register', head: ['Project or solution', 'Kind', 'Baseline', 'Share', 'Status', 'Verification', 'tCO2e'], rows: X.avRows, widths: [2, 1.6, 1.8, 0.6, 0.9, 1, 0.8], size: 7.4 } : null,
      (c.avoid.own || []).length ? { t: 'table', title: 'Reductions at our own sites (already inside Scope 1 and 2, not avoided emissions)', head: ['Project', 'Status', 'tCO2e'], rows: c.avoid.own.map(function (x) { return [{ t: x.name, b: true }, x.status, { t: x.t == null ? '–' : nf(x.t, 1), right: true }]; }), widths: [3, 1, 1] } : null,
      { t: 'callout', title: 'How avoided emissions are reported', text: 'Avoided emissions are reported beside the Scope 1, 2 and 3 inventory and are **never subtracted from it**. Each result is the quantity times the difference between the baseline and the solution emission factors, times the share attributed to us (WBCSD Guidance on Avoided Emissions, 2023). Carbon credits are reported separately from gross emissions.' }], 'What our solutions avoid, reported separately'));
    var P = c.price, eur = function (n) { return n == null ? '–' : '€' + nf(n); }, gbp = function (n) { return n == null ? '–' : '£' + nf(n); }, sch = (P.schemes || []).map(function (id) { return SC.schemes.filter(function (x) { return x.id === id; })[0]; }).filter(Boolean);
    C.push(ch('Carbon pricing, CBAM and carbon credits', 'Carbon markets', [{ t: 'stats', items: [{ v: eur(P.cbamEU), l: 'EU CBAM estimate (' + P.cbamYear + ')' }, { v: nf(P.cbamEmb), l: 'tCO2e embedded in CBAM goods' }, { v: P.icp != null ? nf(P.icp) : '–', l: 'internal carbon price per tCO2e' }, { v: nf(P.creditT), l: 'tCO2e of credits retired' }] },
      T(S.carbon_pricing, miss),
      sch.length ? { t: 'table', title: 'Carbon pricing and credit frameworks screened', head: ['Framework', 'Kind', 'Applies to us', 'Why'], rows: sch.map(function (x) { var sc = (P.screen || []).filter(function (y) { return y.id === x.id; })[0]; return [{ t: x.name, b: true }, x.kind, { t: sc ? (sc.applies ? 'Yes' : 'No') : 'To check', center: true, rag: sc ? (sc.applies ? 'A' : 'G') : undefined }, sc ? sc.why + (sc.applies ? '' : ' Indirect cost: ' + sc.indirect + '.') : x.status]; }), widths: [2.2, 0.9, 0.8, 3.2] } : null,
      P.cbam.length ? { t: 'table', title: 'Goods under a carbon border adjustment', head: ['Market', 'Goods', 'CN', 'Tonnes', 'tCO2e/t', 'Embedded tCO2e', 'Data', 'Estimate'], rows: P.cbam.map(function (x) { return [x.market, { t: x.good, b: true }, x.cn || '', { t: nf(x.tonnes), right: true }, { t: nf(x.see, 2), right: true }, { t: nf(x.emb), right: true }, x.sv, { t: x.cur === 'GBP' ? gbp(x.cost) : eur(x.cost), right: true }]; }), widths: [0.6, 1.3, 0.6, 0.8, 0.7, 1, 1.1, 0.9], size: 7.4, note: 'EU estimate uses a certificate price of ' + eur(P.eua) + ' per tCO2e and the ' + P.cbamYear + ' CBAM factor of ' + P.cbamFactor + '%; UK at ' + gbp(P.uk) + '. Assumptions, not quotes.' } : null,
      P.exp.filter(function (x) { return !(P.screen || []).some(function (y) { return y.id === x.scheme && !y.applies; }); }).length ? { t: 'table', title: 'Carbon taxes and emissions trading', head: ['Facility', 'Scheme', 'Liable tCO2e', 'Price', 'Met with credits', 'Estimate'], rows: P.exp.filter(function (x) { return !(P.screen || []).some(function (y) { return y.id === x.scheme && !y.applies; }); }).map(function (x) { return [{ t: x.site, b: true }, ((SC.schemes.filter(function (s0) { return s0.id === x.scheme; })[0]) || {}).name || '', { t: nf(x.liable), right: true }, nf(x.price) + ' ' + x.cur, (x.offsetPct || 0) + '%', { t: nf(x.cost) + ' ' + x.cur, right: true }]; }), widths: [1.6, 2.2, 0.9, 0.9, 0.8, 1] } : null,
      P.credits.length ? { t: 'table', title: 'Carbon credits retired', head: ['Project', 'Type', 'Standard', 'Vintage', 'tCO2e', 'Use', 'Integrity'], rows: P.credits.map(function (x) { return [{ t: x.project, b: true }, x.type, x.std || x.registry || '', x.vintage, { t: nf(x.t), right: true }, x.use, { t: x.flags.length ? x.flags.length + ' to check' : 'Passed', rag: x.flags.length ? 'A' : 'G', center: true }]; }), widths: [1.8, 1.3, 1.1, 0.6, 0.6, 1.6, 0.8], size: 7.2 } : null,
      { t: 'callout', title: 'How credits are reported and claimed', text: 'Gross emissions are reported before any credits. Credits are kept in a separate register with their type, standard, vintage and use. Quality is checked against the ICVCM Core Carbon Principles and, for compliance or national claims, corresponding adjustments. Only removal credits can neutralise residual emissions at net zero (SBTi Corporate Net-Zero Standard V2.0).' }], 'Carbon taxes, border adjustments and the credits we hold'));
    C.push(part(5, 'Social', 'Our people, the communities we work in, and the people across our value chain.', [['20', 'Our people'], ['21', 'Health and safety'], ['22', 'Diversity, equity and inclusion'], ['23', 'Human rights and Indigenous peoples'], ['24', 'Communities, suppliers and customers']]));
    var w = X.e.workforce || {};
    C.push(ch('Our people', 'People', [T(S.people_strategy, miss), T(S.workforce_profile), [w.under18, w.a18, w.a41, w.a55].some(function (x) { return x != null; }) ? { t: 'chart', kind: 'donut', title: 'Age profile', data: { items: [['Under 18', w.under18], ['18 to 40', w.a18], ['41 to 55', w.a41], ['Over 55', w.a55]].filter(function (x) { return x[1]; }).map(function (x) { return { l: x[0], v: x[1], t: nf(x[1]) }; }), center: nf(w.fte), centerLabel: 'FTE' }, maxH: 60 } : null,
      { t: 'table', title: 'Workforce', head: ['Measure', 'This year'], rows: X.people, widths: [3, 2] }, T(S.training_development)], 'Who we are and how we grow'));
    C.push(ch('Health and safety', 'Safety', [{ t: 'stats', items: [{ v: nf(w.injuries), l: 'Recordable injuries' }, { v: nf(w.deaths), l: 'Fatalities' }, { v: w.ltifr != null ? String(w.ltifr) : '–', l: 'LTIFR' }, { v: w.safetyTrain != null ? w.safetyTrain + '%' : '–', l: 'Safety training' }] }, T(S.health_safety, miss)], 'Keeping everyone safe'));
    C.push(ch('Diversity, equity and inclusion', 'Inclusion', [{ t: 'stats', items: [{ v: c.soc.womenPct != null ? c.soc.womenPct + '%' : '–', l: 'Women in the workforce' }, { v: c.soc.womenMgmtPct != null ? c.soc.womenMgmtPct + '%' : '–', l: 'Women in management' }, { v: c.gov.boardWomenPct != null ? c.gov.boardWomenPct + '%' : '–', l: 'Women on the board' }, { v: w.payGap != null ? w.payGap + '%' : '–', l: 'Gender pay gap' }] }, T(S.dei, miss)], 'A workplace for everyone'));
    C.push(ch('Human rights and Indigenous peoples', 'Rights', [T(S.human_rights, miss), T(S.indigenous)], 'Labour standards, child labour, modern slavery and Indigenous peoples'));
    C.push(ch('Communities, suppliers and customers', 'Value chain', [T(S.community, miss), T(S.supply_chain), T(S.customers_data), tbl('social_initiatives', ['Initiative', 'Outcome', 'Next'], ['initiative', 'outcome', 'next'], [2, 2.6, 2], 'Social initiatives')], 'Beyond our walls'));
    C.push(part(6, 'Performance and roadmap', 'How we performed, where we are going and how this report is put together.', [['25', 'Governance performance'], ['26', 'Progress and next steps'], ['27', 'Targets and roadmap'], ['28', 'Reporting standards'], ['29', 'Data quality and assurance']]));
    C.push(ch('Governance performance', 'Governance', [T(S.governance_performance, miss), T(S.certifications), { t: 'table', head: ['Measure', 'This year'], rows: X.gov, widths: [3, 2] }], 'Board, ethics and systems in numbers'));
    // internal self-scores (ESG score, readiness, alignment) stay in the console: the public report shows progress and the gaps being closed
    C.push(ch('Progress and next steps', 'Progress', [T(S.scorecard_commentary, miss),
      { t: 'table', title: 'Disclosure gaps we are closing', head: ['Pillar', 'Next step'], rows: [['Environment', c.env.why], ['Social', c.soc.why], ['Governance', c.gov.why]].reduce(function (a, p) { return a.concat((p[1] || []).map(function (x) { return [{ t: p[0], b: true }, x]; })); }, []), widths: [1, 4], empty: N && N.toConfirm ? N.toConfirm + ' statement' + (N.toConfirm === 1 ? '' : 's') + ' in this report still to confirm before publication.' : 'No open disclosure gaps.' }], 'Where we stand and what comes next'));
    C.push(ch('Targets and roadmap', 'Roadmap', [tbl('targets', ['Pillar', 'Target', 'Baseline', 'Year', 'Status'], ['pillar', 'target', 'baseline', 'target_year', 'status'], [0.6, 3, 1.6, 0.7, 1]) || T(null, miss), tbl('roadmap', ['Year', 'Focus', 'Actions'], ['year', 'focus', 'actions'], [0.8, 1.6, 4], 'Three-year roadmap')], 'Where we are heading'));
    C.push(ch('Reporting standards', 'Standards', [T(S.standards_overview, miss), tbl('alignment', ['Standard', 'How we apply it', 'Gaps', 'Next steps'], ['standard', 'how_applied', 'gaps', 'next_steps'], [1.2, 3.4, 1.6, 1.6]), tbl('sasb_metrics', ['Industry metric', 'Value', 'Unit', 'Note'], ['metric', 'value', 'unit', 'note'], [2.4, 1, 0.8, 2.4], 'Industry (SASB) metrics')], 'How this report meets each framework'));
    C.push(ch('Data quality and assurance', 'Assurance', [T(S.data_quality, miss), T(S.assurance_readiness), { t: 'callout', title: 'Emission factors', text: 'Emissions are calculated with the ' + em.setLabel + ' factor set and any factors we entered ourselves. Default factors are indicative and are checked against the current official set before publication.' }, (function () { var src = X.e.efsrc || {}, rows = SC.fields.filter(function (f) { return /^(carbon\.f[A-Z]|carbon\.refGwp|scope3\.f[A-Z])/.test(f.id); }).map(function (f) { var sec = f.id.split('.')[0], k = f.id.split('.')[1], v = (X.e[sec] || {})[k], d = src[f.id];
      // the value the calculation uses (an override, else the set's or the default), and where it came from
        var eff = v != null ? v : defOf(sec, k), same = d && Number(d.value) === Number(eff), setL = sec === 'carbon' && k !== 'refGwp' ? 'Factor set: ' + ((SC.factorSets[(X.e.carbon || {}).fset] || SC.factorSets.IPCC).label) : 'GKH indicative default';
        if (eff == null || eff === '') return null; return [{ t: f.label.replace(/^Factor: /, ''), b: true }, { t: String(eff), right: true }, f.unit, same ? d.label : v != null ? 'Entered by the organisation' : setL]; }).filter(Boolean);
      return rows.length ? { t: 'table', title: 'Emission factors used', head: ['Factor', 'Value', 'Unit', 'Source'], rows: rows, widths: [1.4, 0.8, 1, 3], size: 7.4 } : null; })()], 'Data sources, controls and assurance'));
    (function () { var K = conclusionOf(X, S); C.push(ch('Conclusion', 'Conclusion', [T(S.conclusion, K.conclusion), { t: 'callout', title: 'Looking Ahead', text: K.ahead, big: true, noTr: !!S.looking_ahead && nl }], 'What this report shows, and where we go next')); })();
    // the content index in full; tighter: only what is answered, with a count of the rest per standard; tightest: each standard's coverage
    var stdSum = function () { return (X.e.std || []).map(function (s0) { var nm = (SC.std[s0] || {}).name || s0; return [nm, { t: (X.c.coverage[s0] || 0) + '%', right: true }]; }); };
    var IDX = !X.idx.length ? null : lim === 0 ? { t: 'table', head: ['Standard', 'Reference', 'Disclosure', 'Status'], rows: X.idx, widths: [0.9, 1.1, 3.4, 0.9], size: 7.2 }
      : lim === 1 ? { t: 'table', head: ['Standard', 'Reference', 'Disclosure', 'Status'], rows: X.idx.filter(function (r) { return !/^Not yet/.test(String((r[3] && r[3].t) || r[3] || '')); }), widths: [0.9, 1.1, 3.4, 0.9], size: 6.8 }
      : { t: 'table', head: ['Standard', 'Disclosures answered'], rows: stdSum(), widths: [4, 1] };
    C.push(ch('Appendix: content index', 'Appendix', [IDX || T('Choose the standards in the Standards tab to build the content index.'), lim === 1 && X.idx.length ? T('Disclosures not yet answered are left out of this index to keep the report to 100 pages; the full index is in the Standards tab.') : lim >= 2 && X.idx.length ? T('To keep the report to 100 pages, this index shows how much of each standard is answered; the full, disclosure-by-disclosure index is in the Standards tab and can be issued as a separate appendix.') : null], 'Where each disclosure is answered'));
    // ⚖ the legal register: each topic, the international instruments and the national laws of every country we operate in, and where it is reported
    (function () { var L = X.c.laws; if (!L || !L.rows || !L.countries.length) return;
      var NO = {}, ai = L.ai || {}, notes = L.rows.some(function (r) { return r.note; }), anyAi = false, CS = L.countries, own = CS.slice(0, CS.length > 3 ? 2 : 3), rest = CS.slice(own.length);
      C.forEach(function (x) { if (!x.divider) NO[x.title] = x.no; });
      var lawsOf = function (n) { return n.na ? 'Not applicable' : n.laws.map(function (l) { if (l.ai) anyAi = true; return l.t + (l.ai && !ai.reviewed ? ' †' : ''); }).join('; ') || 'To be confirmed'; };
      var rows = L.rows.map(function (r) { var by = {}; r.national.forEach(function (n) { by[n.iso] = n; });
        var row = [{ t: r.topic, b: true }, r.international.join('; ')].concat(own.map(function (c) { return lawsOf(by[c.iso]); }));
        if (rest.length) row.push(rest.map(function (c) { var n = by[c.iso]; return n.na || !n.laws.length ? null : c.name + ': ' + lawsOf(n); }).filter(Boolean).join(' | ') || 'To be confirmed');
        if (notes) row.push(r.note || ''); row.push(NO[r.ch] ? 'Ch. ' + ('0' + NO[r.ch]).slice(-2) : ''); return row; });
      var head = ['Topic', 'International instruments'].concat(own.map(function (c) { return c.name; })).concat(rest.length ? ['Other countries'] : []).concat(notes ? ['How it applies to us'] : []).concat(['Reported in']);
      var nc = own.length + (rest.length ? 1 : 0), widths = [1.2, 1.7].concat(Array(nc).fill(nc > 2 ? 1.3 : 1.9)).concat(notes ? [1.6] : []).concat([0.55]);
      C.push(ch('Appendix: Laws and international standards', 'Appendix', [
        T('We operate in ' + CS.map(function (c) { return c.name; }).join(', ').replace(/, ([^,]*)$/, ' and $1') + '. For each sustainability topic in this report, the table shows the international instruments that set the standard of conduct (the conventions of the International Labour Organization, the United Nations and the OECD) and the principal national laws that apply where we operate, with the chapter where we report on it. Where a national law sets a lower standard than an international instrument, we aim to meet the higher one.'),
        { t: 'table', head: head, rows: rows, widths: widths, size: nc > 2 || notes ? 6.2 : 6.8 },
        T('National laws are listed as at the date of this report' + (anyAi && !ai.reviewed ? '; laws marked † were identified with the help of AI and are being confirmed by legal counsel' : anyAi ? '; the laws identified with the help of AI were checked by legal counsel' : '') + '. The list shows the principal laws for each topic; it is not exhaustive and is not legal advice.')
      ], 'The laws and standards behind each topic'));
    })();
    // 🇪🇺 the EU appendices: for an organisation operating mainly in the EU/EEA, or with entities there (the server decides: calc.eu)
    (function () { var eu = X.c.eu; if (!eu || !eu.applies) return;
      var tx = eu.taxonomy || {}, o = X.o, nm = o.name || 'The organisation', cur = o.currency || '', pc = function (v) { return v == null ? '–' : nf(v, 1) + '%'; };
      var OBJ6 = 'i) climate change mitigation, ii) climate change adaptation, iii) sustainable use and protection of water and marine resources, iv) transition to a circular economy, v) pollution prevention and control and vi) protection and restoration of biodiversity and ecosystems';
      var B = [{ t: 'h', text: 'Overview' },
        T('The EU Taxonomy Regulation (Regulation (EU) 2020/852), part of the European Action Plan on Sustainable Finance, aims to direct capital towards sustainable activities. Activities described in its delegated acts are "eligible"; an eligible activity is "aligned" when it makes a substantial contribution to one of six environmental objectives (' + OBJ6 + '), does no significant harm to the other five, and is carried out in line with the minimum safeguards on human rights, bribery and corruption, taxation and fair competition.'),
        T(eu.level === 'main' ? nm + ' operates mainly in ' + eu.countries[0] + ' and reports the share of its turnover, capital expenditure (CapEx) and operating expenditure (OpEx) that is taxonomy-eligible and taxonomy-aligned, as required by Article 8 of the Taxonomy Regulation for undertakings within the scope of the Corporate Sustainability Reporting Directive.'
          : nm + '\'s main operations are in ' + (o.country || 'its home country') + '. Because the group includes operations in ' + eu.countries.join(', ') + ', and for its investors and lenders in the EU, it reports the share of its turnover, capital expenditure (CapEx) and operating expenditure (OpEx) that is taxonomy-eligible and taxonomy-aligned. These disclosures are voluntary unless the group is within the scope of the Corporate Sustainability Reporting Directive.'),
        T('For ' + (o.year || 'this reporting year') + ', the disclosures follow ' + tx.law + ', which simplified the Taxonomy Disclosures Delegated Act and applies from 1 January 2026. ' + (tx.threshold ? 'We applied its 10% materiality threshold: economic activities that are not material, together accounting for less than 10% of total turnover, CapEx or OpEx, were not assessed for eligibility and alignment. Each KPI was assessed separately, and each amount is counted once, so the same expenditure is not reported under more than one objective.' : 'We did not apply the 10% materiality threshold: every economic activity was assessed. Each amount is counted once, so the same expenditure is not reported under more than one objective.')),
        T(tx.note)];
      var K = tx.kpis || [], DEF = ['net turnover, as presented in the consolidated income statement', 'additions to tangible and intangible assets in the year (including those from business combinations and right-of-use assets), before depreciation, amortisation and re-measurements', 'direct, non-capitalised costs of research and development, building renovation, short-term leases, and maintenance and repair of property, plant and equipment'];
      K.forEach(function (k, i) { var w = ['turnover', 'capital expenditure', 'operating expenditure'][i], amt = k.total != null && k.eligible != null ? ' (' + cur + ' ' + nf(k.total * k.eligible / 100, 1) + ' million)' : '';
        var res = k.kpi.indexOf('OpEx') >= 0 && tx.opexExempt ? 'Our operating expenditure as defined by the Taxonomy is not material to our business model, so, as the Delegated Act allows, it was not assessed for eligibility or alignment.'
          : k.eligible == null ? 'The eligibility and alignment assessment of our ' + w + ' for this period is not complete; the figures will be reported once it is.'
          : k.eligible === 0 ? 'We did not identify any ' + w + ' in respect of eligible activities. As a consequence, none of our ' + w + ' can be classified as aligned.'
          : pc(k.eligible) + ' of our ' + w + amt + ' relates to eligible activities. ' + (k.aligned == null ? 'The alignment assessment is not complete.' : k.aligned === 0 ? 'None of it met all the technical screening criteria, the do no significant harm criteria and the minimum safeguards, so none is reported as aligned.' : pc(k.aligned) + ' is aligned, and ' + pc(k.eligibleNotAligned) + ' is eligible but not aligned.');
        B.push({ t: 'h', text: k.kpi + ' KPI' }, T('As per the EU Taxonomy, ' + w + ' is defined as ' + DEF[i] + '. ' + res + (k.note ? ' ' + k.note : ''))); });
      if ((tx.objectives || []).length) B.push(T('The eligible activities we identified relate to ' + tx.objectives.map(function (x) { return x.toLowerCase(); }).join(' and ') + '. We did not identify eligible activities in respect of ' + tx.noObjectives.map(function (x) { return x.toLowerCase(); }).join(', ') + '.'));
      var SG = tx.safeguards || [], met = SG.filter(function (g) { return g.met === true; }).map(function (g) { return g.area.toLowerCase(); }), gap = SG.filter(function (g) { return g.met === false; }).map(function (g) { return g.area.toLowerCase(); }), unk = SG.filter(function (g) { return g.met == null; }).map(function (g) { return g.area.toLowerCase(); });
      B.push({ t: 'h', text: 'Minimum safeguards' }, T((met.length ? 'We have policies and processes on ' + met.join(', ') + ', in line with the minimum safeguards of Article 18 of the Taxonomy Regulation. ' : '') + (gap.length ? 'We do not yet have them in place for ' + gap.join(', ') + ', so no activity is reported as aligned until they are. ' : '') + (unk.length ? 'Our assessment of ' + unk.join(', ') + ' against the minimum safeguards is to be completed.' : '')));
      B.push({ t: 'table', title: 'EU Taxonomy KPIs', head: ['KPI', 'Total (' + (cur || 'currency') + ' million)', 'Eligible', 'Aligned', 'Eligible, not aligned', 'Not eligible'], widths: [2, 1.3, 0.9, 0.9, 1.1, 1],
        rows: K.map(function (k) { return [{ t: k.kpi, b: true }, { t: k.total != null ? nf(k.total, 1) : '–', right: true }, { t: pc(k.eligible), right: true }, { t: pc(k.aligned), right: true }, { t: pc(k.eligibleNotAligned), right: true }, { t: pc(k.notEligible), right: true }]; }) });
      if ((tx.activities || []).length) B.push({ t: 'table', title: 'Taxonomy-eligible activities', head: ['Economic activity', 'Environmental objective', 'Status'], widths: [3, 2.2, 1.4], rows: tx.activities.map(function (a) { return [{ t: a.activity, b: true }, a.objective, a.status]; }) });
      if (!tx.entered) B.push({ t: 'callout', title: 'To complete before publication', text: 'Enter the eligible and aligned shares of turnover, CapEx and OpEx, and the eligible activities, in the Organisation tab (EU Taxonomy fields).' });
      C.push(ch('Appendix: EU Taxonomy disclosures', 'Appendix', B, 'Turnover, CapEx and OpEx under the EU Taxonomy'));
      // the ESRS data points other EU laws rely on; the chapter where each is reported, or why it is not
      var NO = {}; C.forEach(function (x) { if (!x.divider) NO[x.title] = x.no; });
      var dot = function (on) { return on ? { t: '•', center: true, b: true } : ''; }, L = eu.legislation || [], cnt = eu.counts || {};
      C.push(ch('Appendix: EU legislation data points', 'Appendix', [
        T('ESRS 2 lists the data points that other EU legislation draws on: the Sustainable Finance Disclosure Regulation (SFDR), Pillar 3 of the Capital Requirements Regulation, the Benchmark Regulation and the European Climate Law. The table below shows each one, the legislation that uses it (•), and the chapter of this report where it is reported, or why it is not.'),
        T((cnt.Reported || 0) + ' of ' + L.length + ' data points are reported in this report; ' + (cnt['Not material'] || 0) + ' relate to topics assessed as not material, ' + (cnt['Not relevant'] || 0) + ' are not relevant to our activities' + (cnt['Not yet reported'] ? ' and ' + cnt['Not yet reported'] + ' are not yet reported.' : '.') + ' References follow ESRS Set 1 (Delegated Regulation (EU) 2023/2772); the revised ESRS apply from financial year 2027.'),
        { t: 'table', head: ['Disclosure requirement', 'Data point', 'Description', 'SFDR', 'Pillar 3', 'Benchmark regulation', 'EU Climate Law', 'Chapter / relevance'], widths: [1.3, 0.8, 2.6, 0.55, 0.55, 0.75, 0.6, 1.5], size: 6.6,
          rows: L.map(function (r) { var where = r.status === 'Reported' ? (NO[r.ch] ? 'Ch. ' + ('0' + NO[r.ch]).slice(-2) + ' ' + r.ch : r.ch) : r.status; return [r.dr, r.para, r.label, dot(r.sfdr), dot(r.pillar3), dot(r.benchmark), dot(r.climateLaw), r.status === 'Reported' ? where : { t: where, b: r.status === 'Not yet reported' }]; }) }
      ], 'ESRS data points used by other EU legislation'));
    })();
    C.push(ch(lim >= 2 ? 'Appendix: forward-looking statements' : 'Appendix: glossary and forward-looking statements', 'Appendix', [lim >= 2 ? null : tbl('glossary', ['Term', 'Meaning'], ['term', 'meaning'], [1.3, 4]), T(S.forward_looking),
      { t: 'sign', title: 'Approval', intro: 'This ESG report was approved by the board on the date below.', rows: [{ role: 'Chair of the board', name: '' }, { role: 'Chief executive officer', name: '' }] }], 'Terms used, and approval'));
    var cur = null; C.forEach(function (x) { if (x.divider) { cur = x; x.list = []; } else if (cur) cur.list.push([('0' + x.no).slice(-2), x.title]); });   // the part pages list their chapters with the real numbers
    return D;
  }

  /* ---------- events ---------- */
  function wire(b) {
    lockWire(b); scenWire(b); climWire(b); apiWire(b); gridWire(b);
    b.querySelectorAll('[data-dd]').forEach(function (tx) {   // dd/mm/yyyy typed: checked, then stored as yyyy-mm-dd in the hidden date field
      var pk = tx.parentNode.querySelector('.esg-dpick'), put = function () { var m = tx.value.trim().match(/^(\d{1,2})[\/.\-](\d{1,2})[\/.\-](\d{4})$/), iso = '';
        if (m) { var d = new Date(Date.UTC(+m[3], +m[2] - 1, +m[1])); if (d.getUTCDate() === +m[1] && d.getUTCMonth() === +m[2] - 1) iso = d.toISOString().slice(0, 10); }
        tx.classList.toggle('bad', !!tx.value.trim() && !iso); if (iso || !tx.value.trim()) { if (iso) tx.value = iso.slice(8, 10) + '/' + iso.slice(5, 7) + '/' + iso.slice(0, 4); if (pk.value !== iso) { pk.value = iso; pk.dispatchEvent(new Event('input')); } } };
      tx.addEventListener('change', put); tx.addEventListener('blur', put);
      tx.addEventListener('input', function () { var v = tx.value.replace(/[^\d]/g, ''); if (/^\d{8}$/.test(v)) { tx.value = v.slice(0, 2) + '/' + v.slice(2, 4) + '/' + v.slice(4); put(); } });
      var cal = tx.parentNode.querySelector('.esg-cal'); cal.onclick = function () { try { pk.showPicker(); } catch (x) { pk.focus(); pk.click(); } };
      pk.addEventListener('change', function () { var iso = pk.value; tx.value = iso ? iso.slice(8, 10) + '/' + iso.slice(5, 7) + '/' + iso.slice(0, 4) : ''; tx.classList.remove('bad'); pk.dispatchEvent(new Event('input')); });
    });
    b.querySelectorAll('[data-s][data-k]').forEach(function (el) {
      var h = function () { var s = el.getAttribute('data-s'), k = el.getAttribute('data-k'); V.e[s] = V.e[s] || {}; var v = el.value, prevV = V.e[s][k]; if (v === '') delete V.e[s][k]; else V.e[s][k] = v;
        if (s === 'org' && k === 'country') { var rc = ctyOf(v); if (rc && rc[0] !== V.lastCty) { applyCountry(V.lastCty, rc[0]); V.lastCty = rc[0]; } }   // compared with the last country recognised, not each keystroke
        if (s === 'org' && k === 'industry' && v && v !== prevV) applyIndustry(v);
        if (k === 'fset' && SC.factorSets[v]) { var set = SC.factorSets[v], m = { fDiesel: 'diesel', fPetrol: 'petrol', fJet: 'jet', fLpg: 'lpg', fGas: 'gas', fElec: 'elec' }; V.e.efsrc = Object.assign({}, V.e.efsrc); Object.keys(m).forEach(function (fk) { V.e.carbon[fk] = set[m[fk]]; V.e.efsrc['carbon.' + fk] = { id: '', label: 'Factor set: ' + set.label, value: set[m[fk]] }; var i = $('#ef-carbon-' + fk); if (i) { i.value = set[m[fk]]; i.placeholder = set[m[fk]]; } }); touch('efsrc'); }
        var fk = s + '.' + k; if (V.e.efsrc && V.e.efsrc[fk] && String(V.e.efsrc[fk].value) !== String(v)) { V.e.efsrc = Object.assign({}, V.e.efsrc); V.e.efsrc[fk] = { id: '', label: 'Entered by you', value: v === '' ? null : Number(v) }; touch('efsrc'); var sm = el.closest('label') && el.closest('label').querySelector('.esg-efsrc'); if (sm) sm.textContent = '📚 Entered by you'; }
        touch(s); if (el.tagName === 'SELECT') onlyRefresh(); };   // a choice can show or hide other fields (EcoVadis not applicable)
      el.addEventListener(el.tagName === 'SELECT' ? 'change' : 'input', h);
    });
    var sq = b.querySelector('#esgStdQ'); if (sq) sq.oninput = function () { var q = sq.value.trim().toLowerCase(); b.querySelectorAll('.esg-stdg').forEach(function (g0) { var k = 0; g0.querySelectorAll('.esg-stdc').forEach(function (c0) { var hit = !q || c0.getAttribute('data-std-search').indexOf(q) >= 0; c0.hidden = !hit; if (hit) k++; }); g0.hidden = !k; if (q && k) g0.open = true; }); };
    b.querySelectorAll('[data-std]').forEach(function (cb) { cb.onchange = function () { var s = cb.getAttribute('data-std'), L = (V.e.std || []).filter(function (x) { return x !== s; }); if (cb.checked) L.push(s); V.e.std = L; cb.closest('.esg-stdc').classList.toggle('on', cb.checked); touch('std'); }; });
    if ($('#matFill')) $('#matFill').onclick = function () { matFillRun(null); };
    b.querySelectorAll('[data-matfill]').forEach(function (x) { x.onclick = function () { matFillRun([x.getAttribute('data-matfill')]); }; });
    if ($('#matStart')) $('#matStart').onclick = function () { applyIndustry((V.e.org || {}).industry, true); body(); };
    b.querySelectorAll('[data-matx-add]').forEach(function (x) { x.onclick = function () { matxEdit(null); }; });
    b.querySelectorAll('[data-matx-ed]').forEach(function (x) { x.onclick = function () { matxEdit(x.getAttribute('data-matx-ed')); }; });
    b.querySelectorAll('[data-matx-del]').forEach(function (x) { x.onclick = function () { var k = x.getAttribute('data-matx-del'), t = (V.e.matx || []).filter(function (y) { return y.id === k; })[0]; if (!t) return;
      M.confirmBox('Remove this topic?', '“' + esc(t.name) + '” and its ratings are removed from the material topics.', 'Remove', true).then(function (ok) { if (!ok) return; V.e.matx = V.e.matx.filter(function (y) { return y.id !== k; }); if (V.e.mat) delete V.e.mat[k]; touch('matx'); touch('mat'); body(); }); }; });
    b.querySelectorAll('[data-matk]').forEach(function (cb) { cb.onchange = function () { var k = cb.getAttribute('data-matk'), m = V.e.mat[k]; if (!m) return; var L = (m.kind || []).filter(function (x) { return x !== cb.value; }); if (cb.checked) L.push(cb.value); m.kind = L; touch('mat'); }; });
    b.querySelectorAll('[data-mat]').forEach(function (el) { el.addEventListener(el.tagName === 'SELECT' ? 'change' : 'input', function () { var k = el.getAttribute('data-mat'), f = el.getAttribute('data-mf'); V.e.mat = V.e.mat || {}; var m = V.e.mat[k] = V.e.mat[k] || { imp: 0, fin: 0 }, was = !!(m.imp || m.fin); m[f] = f === 'imp' || f === 'fin' ? Number(el.value) : el.value; touch('mat'); var lv = $('#esgLive'); if (lv) lv.innerHTML = live('material'); if (V.tab === 'material' && (f === 'imp' || f === 'fin') && was !== !!(m.imp || m.fin)) { V.open.mat = k; body(); } }); });
    b.querySelectorAll('[data-ins]').forEach(function (x) { x.onclick = function () { askInsight(x.getAttribute('data-ins')); }; });
    // 🌱 avoided emissions, 🎫 credits, 💱 pricing: lists that open one line at a time
    b.querySelectorAll('[data-open]').forEach(function (x) { x.onclick = function () { var k = x.getAttribute('data-open'), id = x.getAttribute('data-id'); V.open[k] = V.open[k] === id ? '' : id; body(); }; });
    var bind = function (sel, attr, getL, part) { b.querySelectorAll('[' + sel + ']').forEach(function (box) { var i = +box.getAttribute(sel); box.querySelectorAll('[' + attr + ']').forEach(function (el) { el.addEventListener(el.tagName === 'SELECT' ? 'change' : 'input', function () { var L = getL(), it = L && L[i]; if (!it) return; it[el.getAttribute(attr)] = el.value; touch(part); }); }); }); };
    var P0 = function () { V.e.pricing = V.e.pricing || {}; return V.e.pricing; };
    bind('data-avi', 'data-av', function () { return V.e.avoid; }, 'avoid');
    // 🎯 the SDG follows the name and kind while the person has not typed their own
    b.querySelectorAll('[data-avi]').forEach(function (box) { var i = +box.getAttribute('data-avi'), sdgIn = box.querySelector('[data-av="sdg"]'); if (!sdgIn) return;
      sdgIn.addEventListener('input', function () { var x = (V.e.avoid || [])[i]; if (x) delete x.sdgAuto; });
      box.querySelectorAll('[data-av="name"],[data-av="cat"]').forEach(function (el) { el.addEventListener(el.tagName === 'SELECT' ? 'change' : 'input', function () { var x = (V.e.avoid || [])[i]; if (!x) return; var sg = sdgFor(x.name, x.cat);
        sdgIn.placeholder = sg ? 'Suggested: ' + sg : 'e.g. SDG 7'; if (sg && (!x.sdg || x.sdgAuto)) { x.sdg = sg; x.sdgAuto = 1; sdgIn.value = sg; touch('avoid'); } }); }); });
    bind('data-ahi', 'data-ah', function () { return V.e.achieve; }, 'achieve');
    b.querySelectorAll('[data-ahp]').forEach(function (sl) { sl.onchange = function () { var it = (V.e.achieve || [])[+sl.getAttribute('data-ahp')]; if (!it) return; it.pillar = sl.value; it.area = ''; touch('achieve'); body(); }; });
    bind('data-cri', 'data-cr', function () { return V.e.credits; }, 'credits');
    bind('data-cbi', 'data-cb', function () { return P0().cbam; }, 'pricing');
    bind('data-exi', 'data-ex', function () { return P0().exp; }, 'pricing');
    var del = function (attr, getL, part) { b.querySelectorAll('[' + attr + ']').forEach(function (x) { x.onclick = function () { getL().splice(+x.getAttribute(attr), 1); touch(part); body(); }; }); };
    del('data-avdel', function () { return V.e.avoid; }, 'avoid'); del('data-ahdel', function () { return V.e.achieve; }, 'achieve'); del('data-crdel', function () { return V.e.credits; }, 'credits'); del('data-cbdel', function () { return P0().cbam; }, 'pricing'); del('data-exdel', function () { return P0().exp; }, 'pricing');
    var nid = function () { return 'N' + rid().slice(0, 10).toUpperCase(); };
    var add = function (key, L, item) { item.id = nid(); L.push(item); V.open[key] = item.id; touch(key === 'cbam' || key === 'exp' ? 'pricing' : key); body(); };
    if ($('#progRetry')) $('#progRetry').onclick = function () { var id = V.e.id; delete PROG[id]; this.disabled = true; loadProg(id).then(function () { if (V.tab === 'achieve' && V.e.id === id) { var y = scrollY; body(); scrollTo(0, y); } }); };
    // 🏁 achievement photos (kept on the server, up to three each) and ✨ the AI helping to write the result
    b.querySelectorAll('img[data-imgid]').forEach(function (im) { var k = im.getAttribute('data-imgid'); if (!im.getAttribute('src')) imgLoad(V.e.id, k).then(function (u) { if (u) im.src = u; }); });
    b.querySelectorAll('[data-ahphadd]').forEach(function (x) { x.onclick = function () { var f = b.querySelector('[data-ahphin="' + x.getAttribute('data-ahphadd') + '"]'); if (f) f.click(); }; });
    b.querySelectorAll('[data-ahphin]').forEach(function (inp0) { inp0.onchange = function () { var i = +inp0.getAttribute('data-ahphin'), id = V.e.id, it = (V.e.achieve || [])[i]; if (!it) return; var room = 3 - (it.photos || []).length, F = [].slice.call(inp0.files || []).filter(function (f) { return /^image\//.test(f.type); }).slice(0, room); if (!F.length) return;
      toast('Adding ' + F.length + ' photo' + (F.length > 1 ? 's' : '') + '…');
      F.reduce(function (p, f) { return p.then(function () { return shrink(f).then(function (u) { if (!u) throw new Error('That photo could not be read: try JPG or PNG.'); return api('esgImgPut', { id: id, data: u }).then(function (r0) { IMGC[r0.img] = u; if (V.e.id !== id) return; var a = (V.e.achieve || []).filter(function (y) { return y.id === it.id; })[0]; if (!a) return; a.photos = (a.photos || []).concat([{ id: r0.img, cap: '' }]).slice(0, 3); touch('achieve'); }); }); }); }, Promise.resolve())
        .then(function () { if (V.e.id === id && V.tab === 'achieve') { var y = scrollY; body(); scrollTo(0, y); } }, function (e) { fail(e); if (V.e.id === id && V.tab === 'achieve') body(); }); }; });
    b.querySelectorAll('[data-ahcap]').forEach(function (c) { c.oninput = function () { var k = c.getAttribute('data-ahcap').split(':'), it = (V.e.achieve || [])[+k[0]], p = it && (it.photos || [])[+k[1]]; if (!p) return; p.cap = c.value; touch('achieve'); }; });
    b.querySelectorAll('[data-ahphx]').forEach(function (x) { x.onclick = function () { var k = x.getAttribute('data-ahphx').split(':'), it = (V.e.achieve || [])[+k[0]], id = V.e.id; if (!it || !it.photos) return; var gone = it.photos.splice(+k[1], 1)[0]; touch('achieve'); var y = scrollY; body(); scrollTo(0, y);
      if (gone) flush().then(function () { return api('esgImgDel', { id: id, img: gone.id }); }).catch(function () { /* a picture left behind is deleted with the report */ }); }; });
    b.querySelectorAll('[data-ahai]').forEach(function (x) { x.onclick = function () { var it = (V.e.achieve || [])[+x.getAttribute('data-ahai')], id = V.e.id; if (!it) return; if (!String(it.what || '').trim() || it.what === 'New achievement') return toast('Write what was done first.', true);
      x.disabled = true; x.textContent = '✨ Writing…';
      flush().then(function () { bg({ mode: 'esgAchWrite', esg: id, ach: it }, function (r0) { x.disabled = false; x.textContent = '✨ Help me write it'; if (V.e.id !== id) return; achAiShow(it.id, r0); }, function (e) { x.disabled = false; x.textContent = '✨ Help me write it'; fail(e); }); }, function (e) { x.disabled = false; x.textContent = '✨ Help me write it'; fail(e); }); }; });
    // 🏢 the logo
    if ($('#brIn')) $('#brIn').onchange = function () { var f = this.files && this.files[0], id = V.e.id, old = (V.e.brand || {}).logo; if (!f) return;
      logoShrink(f).then(function (u) { if (!u) throw new Error('That logo could not be read: try PNG or JPG.'); return api('esgImgPut', { id: id, data: u }).then(function (r0) { IMGC[r0.img] = u; if (V.e.id !== id) return; V.e.brand = Object.assign({}, V.e.brand, { logo: r0.img }); touch('brand'); if (V.tab === 'org') body(); toast('Logo added: it goes on the back cover');
        if (old) flush().then(function () { return api('esgImgDel', { id: id, img: old }); }).catch(function () {}); }); }).catch(fail); };
    if ($('#brDel')) $('#brDel').onclick = function () { var id = V.e.id, old = (V.e.brand || {}).logo; V.e.brand = Object.assign({}, V.e.brand, { logo: '' }); touch('brand'); body(); if (old) flush().then(function () { return api('esgImgDel', { id: id, img: old }); }).catch(function () {}); };
    if ($('#ahAdd')) $('#ahAdd').onclick = function () { V.e.achieve = V.e.achieve || []; add('achieve', V.e.achieve, { what: 'New achievement', pillar: 'C', status: 'Done', better: 'lower' }); };
    if ($('#ahKpi')) $('#ahKpi').onchange = function () { var k = ((PROG[V.e.id] || {}).kpis || [])[+this.value]; if (!k) return; V.e.achieve = V.e.achieve || []; add('achieve', V.e.achieve, { what: k[0], metric: k[0], unit: k[1], better: k[2], pillar: k[3], status: 'Done' }); };
    if ($('#avSolar')) $('#avSolar').onclick = function () { var b = this, id = V.id; b.disabled = true; b.textContent = '✨ Working it out…'; flush().catch(function () {}).then(function () { return load(id); }).then(function () { var n = (V.e.avoid || []).filter(function (x) { return x.auto === 'vault'; }).length; body(); toast(n ? '☀ ' + n + ' solar line' + (n === 1 ? '' : 's') + ' worked out from Data by month' : 'No solar exported or used on site in Data by month for this period yet', !n); }).catch(function (e) { b.disabled = false; toast(e.message, true); }); };   // the solar lines follow Data by month each time the report opens; this redoes them now
    if ($('#avAdd')) $('#avAdd').onclick = function () { V.e.avoid = V.e.avoid || []; add('avoid', V.e.avoid, { name: 'New project or solution', cat: 'Other', attr: 100, status: 'Planned', verify: 'Estimate' }); };
    if ($('#avTpl')) $('#avTpl').onchange = function () { var t = SC.avoidTemplates[+this.value]; if (!t) return; V.e.avoid = V.e.avoid || []; add('avoid', V.e.avoid, { name: t.name, cat: t.cat, unit: t.unit, base: t.base, sol: t.sol, baseline: t.baseline, attr: 100, status: 'Planned', verify: 'Estimate' }); };
    if ($('#crAdd')) $('#crAdd').onclick = function () { V.e.credits = V.e.credits || []; add('credits', V.e.credits, { project: 'New credit retirement', type: 'Removal credit (nature-based)', ccp: 'Unknown', ca: 'Unknown', use: 'Not decided' }); };
    document.querySelectorAll('[data-prai]').forEach(function (b) { b.onclick = pricingAi; });
    if ($('#cbAdd')) $('#cbAdd').onclick = function () { P0().cbam = P0().cbam || []; add('cbam', P0().cbam, { market: 'EU', good: 'Iron and steel', sv: 'Default values', dest: 'New goods' }); };
    if ($('#exAdd')) $('#exAdd').onclick = function () { P0().exp = P0().exp || []; add('exp', P0().exp, { site: 'New facility', cur: (V.e.org || {}).currency || 'AUD' }); };
    b.querySelectorAll('[data-pv]').forEach(function (el) { el.addEventListener('input', function () { P0()[el.getAttribute('data-pv')] = el.value; touch('pricing'); }); });
    b.querySelectorAll('[data-sch]').forEach(function (cb) { cb.onchange = function () { var id = cb.getAttribute('data-sch'), L = (P0().schemes || []).filter(function (x) { return x !== id; }); if (cb.checked) L.push(id); P0().schemes = L; cb.closest('.esg-stdc').classList.toggle('on', cb.checked); touch('pricing'); }; });
    bind('data-bli', 'data-bl', function () { return V.e.bills; }, 'bills'); del('data-bldel', function () { return V.e.bills; }, 'bills');
    if ($('#blPick')) $('#blPick').onclick = function () { $('#blFile').click(); };
    if ($('#blFile')) $('#blFile').onchange = function () { readBills(this.files); };
    if ($('#blAdd')) $('#blAdd').onclick = function () { V.e.bills = V.e.bills || []; add('bills', V.e.bills, { supplier: 'New bill', cur: (V.e.org || {}).currency || '' }); };
    wireUse();
    b.querySelectorAll('[data-import]').forEach(function (x) { x.onclick = function () { flush().catch(function () {}); importModal(); }; });
    if ($('#lfQ')) { var rerun = function () { LF.n = 40; var r = $('#lfRes'); if (r) { r.innerHTML = libRows(); wireLib(); } };
      $('#lfQ').oninput = function () { LF.q = this.value; rerun(); };
      [['#lfCountry', 'country'], ['#lfCat', 'cat'], ['#lfStd', 'std'], ['#lfField', 'field']].forEach(function (p0) { $(p0[0]).onchange = function () { LF[p0[1]] = this.value; rerun(); }; });
      $('#lfClear').onclick = function () { LF = { q: '', country: '', cat: '', std: '', field: '', n: 40 }; body(); };
      wireLib(); }
    b.querySelectorAll('[data-basecalc]').forEach(function (x) { x.onclick = function (ev) { ev.preventDefault(); x.disabled = true; var ent = V.e;
      flush().catch(function () {}).then(function () { return api('esgBaseCalc', { id: V.id }); }).then(function (r) { x.disabled = false; if (V.e !== ent) return; var c = V.e.carbon = V.e.carbon || {};
        c.baseT = Math.round(r.loc * 100) / 100; if (r.mkt != null) c.baseTMkt = Math.round(r.mkt * 100) / 100;
        ['baseT', 'baseTMkt'].forEach(function (k) { var i = b.querySelector('[data-s="carbon"][data-k="' + k + '"]'); if (i && c[k] != null) i.value = c[k]; });
        touch('carbon'); toast('🧮 Base year: ' + nf(c.baseT, 2) + ' tCO2e location-based' + (r.mkt != null ? ', ' + nf(c.baseTMkt, 2) + ' market-based' : '') + ', from ' + r.from); })
        .catch(function (e) { x.disabled = false; fail(e); }); }; });
    b.querySelectorAll('[data-find]').forEach(function (x) { x.onclick = function (ev) { ev.preventDefault(); var f = x.getAttribute('data-find'), cty = (V.e.org || {}).country || '';
      LF = { q: '', country: '', cat: '', std: '', field: f, n: 40 }; efLoad().then(function () { if (EF.some(function (y) { return y.field === f && y.country === cty; })) LF.country = cty; V.subs = V.subs || {}; V.subs[V.tab] = 'library'; body(); var y = $('#esgBody'); if (y && y.scrollIntoView) y.scrollIntoView({ block: 'start' }); }).catch(fail); }; });
    b.querySelectorAll('[data-sub]').forEach(function (x) { x.onclick = function () { V.subs = V.subs || {}; V.subs[V.tab] = x.getAttribute('data-sub'); body(); }; });
    // 📄 documents
    // ✍ writing again makes a new draft: when this one is already settled, say so first (decisions carry over; a settled version needs no rewrite)
    if ($('#dAi')) $('#dAi').onclick = function () { var N = V.docs && V.docs[V.tab], kind = V.tab;
      if (!N) return writeDoc(kind);
      var open = (N.toConfirm || 0) + (N.checks || []).length, stale = N.rev != null && N.rev < V.e.rev;
      var msg = !open && !stale ? 'This version is reviewed and <b>ready for publication</b>: nothing is left to confirm and the text matches your data. You do not need to write it again; use PDF, Word or Magazine PDF.<br><br>Writing again makes a new draft. Your review decisions carry over and Champ settles what it can from them, but newly written sentences may still need a look.'
        : !open ? 'Your review is done and only the data changed. Writing again updates the text to the new figures; your review decisions carry over, and only sentences that are genuinely new come to the review desk.'
        : 'This version still has ' + open + ' item' + (open === 1 ? '' : 's') + ' to settle. Writing again will not clear them: settle them on the review desk instead (your decisions go straight into the documents).<br><br>Write a new draft anyway? Your decisions so far carry over.';
      M.confirmBox(!open && !stale ? 'Already ready for publication' : 'Write it again?', msg, !open && !stale ? 'Write a new draft anyway' : 'Write it again', false).then(function (ok) { if (ok) writeDoc(kind); }); };
    if ($('#dReview')) $('#dReview').onclick = function () { var kind = V.tab, id = V.id; M.esgReview.open({ id: id, kind: kind, doc: V.docs[kind], whereFix: whereFix, onDoc: function (d) { if (V.id === id) V.docs[kind] = d; }, onClose: function () { if (V.id === id && V.tab === kind) body(); } }); };
    if ($('#dPdf')) $('#dPdf').onclick = function () { var w0 = M.studio && M.studio.needsPrint({ lang: $('#dLang').value }) ? window.open('', '_blank') : null; flush().then(function () { makeDoc(V.tab, 'pdf', w0); }, function (e) { if (w0) w0.close(); if (!e.shown) fail(e); }); };   // the print window opens at the click, before the waiting
    if ($('#dMag')) $('#dMag').onclick = function () { var w0 = window.open('', '_blank'); if (w0) w0.document.write('<p style="font:16px sans-serif;padding:40px">Designing the magazine edition: finding photos and laying out the pages…</p>'); flush().then(function () { makeDoc(V.tab, 'mag', w0); }, function (e) { if (w0) w0.close(); if (!e.shown) fail(e); }); };
    var xbrlRun = function (std, module, more) { return function () { var b = this; b.disabled = true; flush().then(function () { return api('esgXbrl', Object.assign({ id: V.id, std: std, module: module }, more || {})); }).then(function (r) { b.disabled = false;   // 🏷 the report as Inline XBRL (VS Basic, or IFRS S2)
        var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([r.html], { type: 'application/xhtml+xml' })); a.download = r.file; document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 2000);
        M.modal('<h3 style="margin:0 0 6px">🏷 XBRL report downloaded</h3><p style="margin:0 0 8px"><b>' + esc(r.file) + '</b>: ' + r.tagged + ' facts tagged with the ' + esc(r.taxonomy.name) + ' (' + esc(r.taxonomy.version) + ')' + (std === 's2' ? ', IFRS S2 (climate).' : std === 'esrs' ? ', ESRS 2' + (r.topics.length ? ' and ' + r.topics.join(', ') : '') + '.' : module === 'comprehensive' ? ', Basic and Comprehensive Modules.' : ', Basic Module.') + ' It opens in any browser as a normal page; banks\' and regulators\' systems read the tagged figures.</p>' +
          (r.missing.length ? '<p style="margin:8px 0 4px"><b>Not tagged (' + r.missing.length + ')</b>: add the figure, or the standard asks for something Champ does not hold yet</p><ul style="margin:0 0 8px 18px;padding:0;font-size:13px">' + r.missing.map(function (m) { return '<li>' + esc(m.sect) + ' · ' + esc(m.label) + ': <span class="muted">' + esc(m.why) + '</span></li>'; }).join('') + '</ul>' : '<p class="good">Every figure Champ holds for this standard is tagged.</p>') +
          (r.draft ? '<p style="background:#fef3c7;border:1px solid #f59e0b;border-radius:6px;padding:8px 10px;font-size:13px;margin:8px 0"><b>Draft taxonomy.</b> EFRAG has not released the final XBRL taxonomy for the revised ESRS yet (expected around the end of 2026), so concept names can still change. Use this file to prepare and review; export again once Champ moves to the final taxonomy, before filing.</p>' : '') + '<p class="muted" style="font-size:12.5px;margin:6px 0 0">' + (std === 's2' ? 'Built on the official IFRS taxonomy and checked with the Arelle validator. ' : std === 'esrs' ? 'Built on EFRAG\'s draft taxonomy and checked with the Arelle validator. ' : 'Champ checks the structure and the official names. ') + 'Before filing with a regulator, check the file with their own validator: their filing rules can add requirements. The company identifier is its registration number.</p><div class="row" style="justify-content:flex-end;margin-top:10px"><button class="btn btn-gold" type="button" onclick="MBS.closeModal()">Done</button></div>');
      }, function (e) { b.disabled = false; if (!e.shown) fail(e); }); }; };
    if ($('#dXbrl')) $('#dXbrl').onclick = function () { var sz = (V.calc || {}).size || {};   // 🏷 which part of the voluntary standard: Basic alone, or with the Comprehensive Module
      M.modal('<h3 style="margin:0 0 6px">🏷 XBRL on the Voluntary Standard (VS)</h3><p style="margin:0 0 10px">Which modules? ' + (sz.band ? '<span class="muted">For a ' + esc(String(sz.label || '').toLowerCase()) + ' company Champ suggests ' + (sz.band === 'micro' ? 'the Basic Module.' : 'Basic and Comprehensive.') + '</span>' : '') + '</p><div class="row" style="gap:8px;flex-wrap:wrap"><button class="btn' + (sz.band === 'micro' ? ' btn-gold' : '') + '" type="button" id="xVsB">Basic Module (B1 to B11)</button><button class="btn' + (sz.band !== 'micro' ? ' btn-gold' : '') + '" type="button" id="xVsC">Basic and Comprehensive (B1 to C9)</button></div><p class="muted" style="font-size:12.5px;margin:10px 0 0">The Comprehensive Module adds the strategy, policies, targets and transition plan, climate risks, more workforce figures, human rights and board gender diversity, the descriptions taken from your written report.</p>');
      $('#xVsB').onclick = function () { M.closeModal(); xbrlRun('vs', 'basic').call($('#dXbrl')); }; $('#xVsC').onclick = function () { M.closeModal(); xbrlRun('vs', 'comprehensive').call($('#dXbrl')); }; }; if ($('#dXbrlS2')) $('#dXbrlS2').onclick = xbrlRun('s2');
    // 🇪🇺 ESRS: ESRS 2 always; the topical standards the person marks material (Champ suggests them from the materiality assessment)
    var ESRS_OF = { ghg: 'E1', adapt: 'E1', energy: 'E1', pollution: 'E2', chemicals: 'E2', water: 'E3', biodiv: 'E4', waste: 'E5', materials: 'E5', safety: 'S1', wellbeing: 'S1', people: 'S1', labour: 'S1', dei: 'S1', rights: 'S1', supply: 'S2', community: 'S3', indigenous: 'S3', customers: 'S4', access: 'S4', cyber: 'S4', ethics: 'G1', competition: 'G1', policy: 'G1' };
    var ESRS_T = [['E1', 'Climate change'], ['E2', 'Pollution'], ['E3', 'Water and marine resources'], ['E4', 'Biodiversity and ecosystems'], ['E5', 'Resource use and circular economy'], ['S1', 'Own workforce'], ['S2', 'Workers in the value chain'], ['S3', 'Affected communities'], ['S4', 'Consumers and end-users'], ['G1', 'Business conduct']], ESRS_DATA = { E1: 1, E3: 1, E5: 1, S1: 1, G1: 1 };
    if ($('#dXbrlEsrs')) $('#dXbrlEsrs').onclick = function () { var sug = {};
      Object.keys((V.e && V.e.mat) || {}).forEach(function (k) { var v = V.e.mat[k] || {}; if (ESRS_OF[k] && ((v.imp || 0) >= 3 || (v.fin || 0) >= 3)) sug[ESRS_OF[k]] = 1; });
      M.modal('<h3 style="margin:0 0 6px">🇪🇺 XBRL on the revised ESRS</h3><p style="margin:0 0 8px">ESRS 2 (general disclosures) is always included. Which topical standards are material?' + (Object.keys(sug).length ? ' <span class="muted">Ticked from your materiality assessment (high or very high impact or financial rating).</span>' : '') + '</p>' +
        '<div class="esrs-pick">' + ESRS_T.map(function (t) { return '<label><input type="checkbox" data-esrs="' + t[0] + '"' + (sug[t[0]] ? ' checked' : '') + '><span class="ep-code">' + t[0] + '</span><span class="ep-name">' + esc(t[1]) + (ESRS_DATA[t[0]] ? '' : '<small>No Champ figures yet</small>') + '</span></label>'; }).join('') + '</div>' +
        '<label class="esrs-comp"><input type="checkbox" id="xEsrsComp"><span>The statement fully complies with the revised ESRS (otherwise it is marked as voluntary use)</span></label>' +
        '<p style="background:#fef3c7;border:1px solid #f59e0b;border-radius:6px;padding:8px 10px;font-size:12.5px;margin:10px 0 0">This uses EFRAG\'s <b>draft</b> taxonomy (2026-08-30). The final taxonomy is expected around the end of 2026: prepare and review with this file, and export again before filing.</p>' +
        '<div class="row" style="justify-content:flex-end;gap:8px;margin-top:10px"><button class="btn" type="button" onclick="MBS.closeModal()">Cancel</button><button class="btn btn-gold" type="button" id="xEsrsGo">Download</button></div>');
      $('#xEsrsGo').onclick = function () { var tp = [].slice.call(document.querySelectorAll('[data-esrs]')).filter(function (c) { return c.checked; }).map(function (c) { return c.getAttribute('data-esrs'); }), comp = !!($('#xEsrsComp') || {}).checked;
        M.closeModal(); xbrlRun('esrs', null, { topics: tp, complies: comp }).call($('#dXbrlEsrs')); }; };
    if ($('#dPrev')) $('#dPrev').onclick = function () { flush().then(function () { makeDoc(V.tab, 'preview'); }, function (e) { if (!e.shown) fail(e); }); };
    wireMag();
    if ($('#dDocx')) $('#dDocx').onclick = function () { flush().then(function () { makeDoc(V.tab, 'docx'); }, function (e) { if (!e.shown) fail(e); }); };
    if ($('#dTheme')) $('#dTheme').onchange = function () { THEME = this.value; var b = $('#dPhotoBox'); if (b) { b.outerHTML = photoBox(); wirePhotos(); } };
    wirePhotos();
  }
  // leaving with changes not yet saved: save them now
  window.addEventListener('hashchange', function () { Object.keys(Q).forEach(function (id) { if (Object.keys(Q[id].parts).length) saveNow(id).catch(function () {}); }); });
  window.addEventListener('beforeunload', function (ev) { var busy = Object.keys(Q).some(function (id) { return Object.keys(Q[id].parts).length || Q[id].saving; }); Object.keys(Q).forEach(function (id) { saveNow(id).catch(function () {}); }); if (busy) { ev.preventDefault(); ev.returnValue = ''; } });

  /* ---------- 🌱 the CSO view (Management & leadership): every ESG report at a glance, for the Chief Sustainability Officer ---------- */
  function csoPage() {
    view().innerHTML = '<div class="empty">Gathering every ESG report…</div>';
    return Promise.all([schema(), api('esgCso', { year: V.csoYear || '' })]).then(function (r) {
      var d = r[1], T = d.totals, R = d.rows, v = view();
      document.title = 'CSO view · GKH Project Champ';
      var head = '<div class="row plan-head" style="margin-bottom:12px"><h2 style="font-size:21px">🌱 CSO view</h2><span class="muted">Every ESG report at a glance: the footprint, the scores, how ready each report is and what is due</span><span class="sp"></span>' +
        (d.years.length > 1 ? '<label class="cso-yr">Reporting year <select id="csoYr">' + d.years.map(function (y) { return '<option' + (y === d.year ? ' selected' : '') + '>' + esc(y) + '</option>'; }).join('') + '</select></label>' : '') + (R.length ? '<button class="btn" type="button" id="csoAsk">✨ Brief me</button>' : '') + '<a class="btn btn-gold" href="#esg">🌿 ESG reports</a></div>';
      if (!R.length) { v.innerHTML = head + '<div class="card empty" style="padding:36px">No ESG reports yet. Open <a href="#esg">🌿 ESG &amp; Sustainability</a> and start one (or a sample) to see them here.</div>'; return; }
      var flags = [], RY = R.filter(function (x) { return !d.year || x.year === d.year; });
      RY.forEach(function (x) { var L = function (t, c) { flags.push('<li><span class="dot dot-' + c + '"></span> <a href="#esg/' + esc(x.id) + '/overview"><b>' + esc(x.name) + '</b></a> ' + t + '</li>'); };
        if (x.deaths) L('reported ' + nf(x.deaths) + (Number(x.deaths) === 1 ? ' fatality' : ' fatalities') + ': the board needs the investigation and the actions', 'red');
        if (!x.tgt) L('has no emissions reduction target (IFRS S2 §33)', 'amber');
        if (x.readiness < 50) L('is ' + x.readiness + '% ready against its chosen standards', x.readiness < 30 ? 'red' : 'amber');
        if (!x.statement && !x.report) L('has no statement or report written yet', 'grey');
        if (!/limited|reasonable/i.test(x.assurance || '')) L('has no external assurance planned', 'grey');
        if (x.creditQ != null && x.creditQ < 50) L('holds carbon credits where only ' + x.creditQ + '% pass the integrity checks', 'amber');
        if (x.cbamEU) L('faces an estimated €' + nf(x.cbamEU) + ' of EU CBAM: first surrender due 30 September 2027', 'amber');
        if (x.bench && x.intensity != null && x.intensity > x.bench) L('runs ' + nf((x.intensity / x.bench - 1) * 100) + '% above the sector intensity', 'amber'); });
      var mx = Math.max.apply(null, RY.map(function (x) { return x.total || 0; }).concat([1]));
      var stack = RY.slice(0, 12).map(function (x) { var w = function (n) { return Math.max(0, (n || 0) / mx * 100); };
        return '<div class="cso-st"><a href="#esg/' + esc(x.id) + '/carbon">' + esc(x.name) + '</a><i><b class="s1" style="width:' + w(x.s1) + '%" title="Scope 1: ' + nf(x.s1) + ' t"></b><b class="s2" style="width:' + w(x.s2) + '%" title="Scope 2: ' + nf(x.s2) + ' t"></b><b class="s3" style="width:' + w(x.s3) + '%" title="Scope 3: ' + nf(x.s3) + ' t"></b></i><em>' + nf(x.total) + ' t</em></div>'; }).join('');
      var docOf = function (x) { var f = function (D, n) { return D ? '<span class="pill t-green" title="v' + D.ver + ', ' + esc(when(D.at)) + '">' + n + ' v' + D.ver + '</span>' : '<span class="pill">' + n + ' –</span>'; }; return f(x.statement, 'Statement') + ' ' + f(x.report, 'Report'); };
      v.innerHTML = head + '<div class="grid pkpis">' +
          tile('Group footprint' + (d.year ? ' ' + d.year : ''), nf(T.total) + ' tCO2e', 'Scope 1 ' + nf(T.s1) + ' · Scope 2 ' + nf(T.s2) + ' · Scope 3 ' + nf(T.s3), 'grey') +
          tile('Average ESG score', (T.esg == null ? '–' : T.esg) + ' / 100', 'E ' + T.env + ' · S ' + T.soc + ' · G ' + T.gov + ' across ' + pl(T.n, 'report') + (d.year ? ' for ' + d.year : ''), rag(T.esg)) +
          tile('Report readiness', (T.readiness == null ? '–' : T.readiness) + '%', T.docs + ' of ' + T.n + ' with a document · ' + T.assured + ' assured', rag(T.readiness)) +
          tile('Avoided emissions', nf(T.avoided) + ' tCO2e', 'beside the footprint, not netted · ' + nf(T.credits) + ' t of credits retired', T.avoided ? 'green' : 'grey') + '</div>' +
        ((T.cbamEU || T.cbamUK) ? '<div class="card cso-cbam">💱 <b>Carbon border adjustment exposure</b>: ' + (T.cbamEU ? '€' + nf(T.cbamEU) + ' EU CBAM' : '') + (T.cbamEU && T.cbamUK ? ' · ' : '') + (T.cbamUK ? '£' + nf(T.cbamUK) + ' UK CBAM' : '') + ' <span class="muted">(estimates from each report\'s Pricing &amp; CBAM tab)</span></div>' : '') +
        '<div class="esg-ov">' +
          '<div class="card"><h3>Emissions by organisation</h3><div class="cso-leg"><span class="s1">Scope 1</span><span class="s2">Scope 2</span><span class="s3">Scope 3</span></div>' + stack + '</div>' +
          '<div class="card"><h3>Readiness by standard</h3>' + (d.byStd.length ? bars(d.byStd.map(function (x) { return [stdShort(x.std) + ' (' + x.n + ')', x.cov]; }), '%') : '<p class="muted">No standards chosen yet.</p>') + '<p class="muted" style="font-size:12px;margin:0">The average share of each standard\'s disclosures covered by the data, across the reports that use it.</p></div>' +
          '<div class="card"><h3>Needs attention</h3>' + (flags.length ? '<ul class="cso-flags">' + flags.slice(0, 14).join('') + '</ul>' : '<p class="muted">Nothing flagged.</p>') + '</div>' +
          '<div class="card"><h3>Reporting calendar</h3>' + (d.calendar.length ? '<ul class="cso-cal">' + d.calendar.map(function (c) { var past = c.when < new Date().toISOString().slice(0, 10); return '<li class="' + (past ? 'past' : '') + '"><b>' + esc(dt(c.when)) + '</b><span class="pill">' + esc(stdShort(c.std)) + '</span><div>' + esc(c.what) + '</div></li>'; }).join('') + '</ul><p class="muted" style="font-size:12px;margin:8px 0 0">For the standards your reports use; status as checked November 2026. Confirm which group each organisation falls in.</p>' : '<p class="muted">Choose standards in the reports to see the dates that apply.</p>') + '</div>' +
          '<div class="card esg-wide"><h3>Every report <small class="muted" style="font-weight:500;font-size:12.5px">(all years; the figures above are for ' + esc(d.year || 'every year') + ')</small></h3><div class="tbl-wrap"><table class="tbl esg-tbl cso-tbl"><thead><tr><th>Organisation</th><th>Year</th><th>ESG</th><th>E · S · G</th><th>tCO2e</th><th>Intensity vs sector</th><th>Target</th><th>Avoided</th><th>Readiness</th><th>Documents</th><th>Assurance</th></tr></thead><tbody>' +
            R.map(function (x) { return '<tr><td><a href="#esg/' + esc(x.id) + '/overview"><b>' + esc(x.name) + '</b></a><div class="muted" style="font-size:11.5px">' + esc([x.industry, x.country].filter(Boolean).join(' · ')) + '</div></td><td>' + esc(x.year) + '</td><td><b class="t-' + rag(x.esg) + '">' + x.esg + '</b></td><td>' + x.env + ' · ' + x.soc + ' · ' + x.gov + '</td><td>' + nf(x.total) + '</td>' +
              '<td>' + (x.intensity != null ? nf(x.intensity, 1) + (x.bench ? ' <small class="' + (x.intensity <= x.bench ? 't-green' : 't-amber') + '">(' + (x.intensity <= x.bench ? '▼ ' : '▲ ') + nf(Math.abs(x.intensity / x.bench - 1) * 100) + '%)</small>' : '') : '–') + '</td><td>' + esc(x.tgt || '–') + (x.netZero ? '<div class="muted" style="font-size:11.5px">Net zero ' + esc(x.netZero) + '</div>' : '') + '</td><td>' + (x.avoided ? nf(x.avoided) + ' t' : '–') + '</td>' +
              '<td><b class="t-' + rag(x.readiness) + '">' + x.readiness + '%</b><div class="esg-std">' + x.std.slice(0, 4).map(function (z) { return '<span>' + esc(stdShort(z)) + '</span>'; }).join('') + '</div></td><td>' + docOf(x) + '</td><td>' + esc(x.assurance || 'None') + '</td></tr>'; }).join('') + '</tbody></table></div>' +
            '<p class="muted" style="font-size:12px;margin:8px 0 0">' + esc(d.method) + '. Scores are a management guide, not a rating agency score.</p></div></div>';
      var ys = $('#csoYr'); if (ys) ys.onchange = function () { V.csoYear = this.value; csoPage().catch(fail); };
      var ask = $('#csoAsk'); if (ask) ask.onclick = function () { if (M.guide && M.guide.ask) M.guide.ask('As my sustainability adviser, give me a CSO briefing across all our ESG reports: the footprint, the biggest risks and gaps, the reporting deadlines coming up, and the three things to do first.'); else toast('Open 🎙 Ask Champ, bottom right'); };
    });
  }
  M.addView('cso', 'CSO view', function () { return csoPage(); }, 'cso');

  M.addView('esg', 'ESG & Sustainability', function (parts) { return parts[0] ? entityPage(parts[0], parts[1]) : listPage(); }, 'esg');
  M.esgReadSheet = readSheet;   // the CSV and Excel reader, also used by the Sustainability vault
  M.esg = { logoOf: function (e) { var lg = ((e || {}).brand || {}).logo; return lg ? imgLoad(e.id, lg).catch(function () { return null; }) : Promise.resolve(null); }, polx: function (id) { return api('esgPolicyStatus', { id: id }).then(function (d) { POLX[id] = d; return d; }); }, whereFix: whereFix, closingPrep: closingPrep, closing: function (id) { return CLOSE[id]; }, enrich: enrich, loadProg: loadProg, trend: TREND, loadSdg: loadSdg, reportDoc: reportDoc, statementDoc: statementDoc, state: function () { return V; } };   // for tests
})();
