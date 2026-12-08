/* GKH Project Champ: switch the language of the website and the console on the fly.
   🌐 in the top-right cluster. Text is translated by the AI (chat function, mode "i18n") once per language and
   cached on the server (Netlify Blobs) and in this browser, so it is quick after the first time.
   Website and console: everything on screen (menus, labels, tables, lists, drop-downs, chips, tips); what people type in boxes stays as typed.
   The choice also sets Champ's language. English is the original and needs no translation. */
(function () {
  'use strict';
  var API = '/.netlify/functions/chat';
  var LANGS = [['en', 'English', 'EN'], ['ms', 'Bahasa Melayu', 'MS'], ['id', 'Bahasa Indonesia', 'ID'], ['ta', 'தமிழ்', 'TA'], ['zh', '简体中文', '中文'], ['hi', 'हिन्दी', 'HI'],
    ['ar', 'العربية', 'AR'], ['fa', 'فارسی', 'FA'], ['vi', 'Tiếng Việt', 'VI'], ['th', 'ไทย', 'TH'], ['tl', 'Filipino', 'TL'], ['ja', '日本語', 'JA'], ['ko', '한국어', 'KO'],
    ['es', 'Español', 'ES'], ['fr', 'Français', 'FR'], ['de', 'Deutsch', 'DE'], ['pt', 'Português', 'PT'], ['sw', 'Kiswahili', 'SW'], ['rw', 'Kinyarwanda', 'RW'], ['km', 'ខ្មែរ (Khmer)', 'KM']];
  var BY = {}; LANGS.forEach(function (l) { BY[l[0]] = l; });
  var isConsole = /\/admin\//.test(location.pathname);
  var ls = function (k, v) { try { if (v === undefined) return localStorage.getItem(k); if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) { return null; } };
  var lang = BY[ls('champLang')] ? ls('champLang') : 'en';
  var root = document.documentElement;
  root.setAttribute('lang', lang === 'en' ? 'en-AU' : lang);

  // what gets translated
  var SKIP = 'script,style,noscript,code,pre,svg,textarea,input,[contenteditable],[data-noi18n],.cc-box,.ct-langmenu,.ref';
  var CONSOLE_UI = 'nav,button,.btn,label,th,h1,h2,h3,h4,legend,summary,.side-h,.card-h,.pcol-h,.pcol header small,.cs-tile span,.cs-tile small,.cs-note,.cs-health small,.cs-tagline,.empty,.noaccess,.pflag,.gkh-bar,.login-card,.ct-panel,.tabs,[role=tab],.pkpis,.hint,.help,p.muted,small.muted';
  var CONSOLE_DATA = 'td,.pc-name,.pc-title,.pc-meta,.who,#newPlanJob,.gantt,.gt-name,.bar-label,[data-plan] b,.plan-name,.ptask,.ttl';
  var SKIP_TEXT = /^[\s\d.,:;%$€£¥+\-–—/()#@*×x=<>|·•→←↻✓✕⇄✨📊▦📅＋🔐🕘🎨🌐☀☾]*$/;
  var orig = new WeakMap(), origAttr = new WeakMap();
  var mem = {};   // lang -> { english: translation }
  // 🏷 Champ's name in each language (as netlify/lib/names.mjs): in Malay Champ is "Juara", Project Champ "Projek Juara"
  var NAMES = { ms: { champ: 'Juara', project: 'Projek Juara' } };
  function fixNames(l, s) {
    var n = NAMES[l]; if (!n || typeof s !== 'string') return s;
    return s.replace(/\b(?:Project|Projek|Proyek)\s+Champ(?:i)?\b/g, n.project).replace(/\bChamp(?:i)?(nya|lah)?\b/g, function (m, suf) { return n.champ + (suf || ''); });
  }
  function cacheOf(l) {
    if (!mem[l]) { try { mem[l] = JSON.parse(ls('champI18n:' + l) || '{}'); } catch (e) { mem[l] = {}; }
      if (NAMES[l]) Object.keys(mem[l]).forEach(function (k) { mem[l][k] = fixNames(l, mem[l][k]); }); }   // what was saved before the name was set
    return mem[l];
  }
  function saveCache(l) {
    try { var s = JSON.stringify(mem[l]); if (s.length > 900000) { mem[l] = {}; s = '{}'; } localStorage.setItem('champI18n:' + l, s); } catch (e) {}
  }
  function wanted(el) {
    return !!el && !el.closest(SKIP);   // GKH Project Champ: the whole console, not only its labels (someone who reads no English must not meet half-English screens)
  }
  function collect(scope) {
    var items = [], w = document.createTreeWalker(scope || document.body, NodeFilter.SHOW_TEXT, null);
    for (var n = w.nextNode(); n; n = w.nextNode()) {
      var o = orig.has(n) ? orig.get(n) : n.nodeValue, t = o.trim();
      if (!t || t.length > 700 || SKIP_TEXT.test(t) || !/\p{L}/u.test(t) || !wanted(n.parentElement)) continue;
      if (!orig.has(n)) orig.set(n, o);
      items.push({ n: n, t: t });
    }
    (scope && scope.querySelectorAll ? scope : document).querySelectorAll('[placeholder],[title],[aria-label]').forEach(function (el) {
      if (!wanted(el) && !(el.matches && el.matches('input,textarea') && wanted(el.parentElement))) return;
      ['placeholder', 'title', 'aria-label'].forEach(function (a) {
        var m = origAttr.get(el) || {}; var v = a in m ? m[a] : el.getAttribute(a);
        if (!v || !/\p{L}/u.test(v) || v.length > 300) return;
        m[a] = v; origAttr.set(el, m); items.push({ el: el, a: a, t: v.trim() });
      });
    });
    return items;
  }
  function put(it, tr) {
    if (it.n) { var o = orig.get(it.n); it.n.nodeValue = o.replace(it.t, tr); }
    else it.el.setAttribute(it.a, tr);
  }
  function restore(scope) {
    var w = document.createTreeWalker(scope || document.body, NodeFilter.SHOW_TEXT, null);
    for (var n = w.nextNode(); n; n = w.nextNode()) if (orig.has(n)) n.nodeValue = orig.get(n);
    document.querySelectorAll('[placeholder],[title],[aria-label]').forEach(function (el) { var m = origAttr.get(el); if (m) Object.keys(m).forEach(function (a) { el.setAttribute(a, m[a]); }); });
  }
  // what is still untranslated is gathered from every redraw and sent together (a few big requests instead of one per redraw)
  var busy = 0, queue = [], waiters = [], flushT = null, inflight = 0, failNote = 0;
  function flush() {
    flushT = null; if (!queue.length || inflight >= 3) return;
    var l = lang, cache = cacheOf(l), batch = [];
    while (queue.length && batch.length < 80) { var t = queue.shift(); if (cache[t] == null && batch.indexOf(t) < 0) batch.push(t); }
    if (!batch.length) { settle(); if (queue.length) flush(); return; }
    inflight++; busy++; root.classList.add('i18n-busy');
    fetch(API, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ mode: 'i18n', lang: l, strings: batch }) })
      .then(function (r) { return r.json().then(function (j) { if (!r.ok) { var e = new Error(j.error || 'Translation unavailable'); e.retry = r.status === 429 || r.status >= 500; throw e; } return j; }); })
      .then(function (j) { Object.keys(j.map || {}).forEach(function (k) { cache[k] = fixNames(l, j.map[k]); }); saveCache(l); })
      .catch(function (e) { if (Date.now() - failNote > 60000) { failNote = Date.now(); note(e.message); } if (e.retry) setTimeout(function () { batch.forEach(function (t) { if (queue.indexOf(t) < 0) queue.push(t); }); schedule(8000); }, 0); })
      .then(function () { inflight--; busy--; if (!busy) root.classList.remove('i18n-busy'); settle(); if (queue.length) schedule(60); });
    if (queue.length) flush();   // up to three requests at a time
  }
  function schedule(ms) { if (!flushT) flushT = setTimeout(flush, ms == null ? 250 : ms); }
  function settle() { var l = lang, cache = cacheOf(l); waiters = waiters.filter(function (w) { if (w.l !== l) return false; var left = false; w.items.forEach(function (it) { if (cache[it.t] != null) put(it, cache[it.t]); else left = true; }); return left; }); }
  function translate(scope) {
    if (lang === 'en') return Promise.resolve();
    var l = lang, cache = cacheOf(l), items = collect(scope), need = 0;
    items.forEach(function (it) { if (cache[it.t] != null) put(it, cache[it.t]); else { need++; if (queue.indexOf(it.t) < 0) queue.push(it.t); } });
    if (!need) return Promise.resolve();
    waiters.push({ l: l, items: items.filter(function (it) { return cache[it.t] == null; }) });
    if (!scope) root.classList.add('i18n-busy');
    schedule(); return Promise.resolve();
  }
  function note(msg) {
    var d = document.createElement('div'); d.className = 'ct-note'; d.textContent = msg;
    d.style.cssText = 'position:fixed;top:14px;left:50%;transform:translateX(-50%);z-index:2147483003;background:#7C2D12;color:#fff;padding:8px 16px;border-radius:999px;font:700 13px Manrope,sans-serif';
    document.body.appendChild(d); setTimeout(function () { d.remove(); }, 4000);
  }
  function setLang(l, fromChat) {
    if (!BY[l] || l === lang) return;
    lang = l; ls('champLang', l); root.setAttribute('lang', l === 'en' ? 'en-AU' : l);
    if (!fromChat) { ls('champChatLang', l); window.dispatchEvent(new CustomEvent('champ:lang', { detail: l })); }
    var b = document.getElementById('champLangBtn'); if (b) b.innerHTML = '🌐 ' + BY[l][2];
    restore(); if (l !== 'en') translate();
  }
  // the chat's own language picker keeps the page in step (but "Auto" leaves the page alone)
  window.addEventListener('champ:chatlang', function (e) { if (BY[e.detail]) setLang(e.detail, true); });

  function picker() {
    var ctl = window.ChampCtl && window.ChampCtl(); if (!ctl || document.getElementById('champLangBtn')) return;
    var b = document.createElement('button');
    b.type = 'button'; b.id = 'champLangBtn'; b.className = 'ct-lang'; b.setAttribute('aria-haspopup', 'true'); b.setAttribute('aria-expanded', 'false');
    b.title = 'Language'; b.setAttribute('aria-label', 'Change language'); b.innerHTML = '🌐 ' + BY[lang][2];
    ctl.insertBefore(b, ctl.firstChild);
    var m = document.createElement('div'); m.className = 'ct-langmenu'; m.hidden = true; m.setAttribute('role', 'menu');
    document.body.appendChild(m);
    var draw = function () {
      m.innerHTML = '<b>🌐 Language</b>' + LANGS.map(function (x) { return '<button type="button" role="menuitem" data-l="' + x[0] + '"' + (x[0] === lang ? ' aria-current="true"' : '') + '>' + x[1] + '</button>'; }).join('') +
        '<small>' + (isConsole ? 'Everything on screen is translated by AI; what you type stays as typed.' : 'Translated by AI.') + ' Champ answers in the same language.</small>';
    };
    var open = function (on) { if (on) draw(); m.hidden = !on; b.setAttribute('aria-expanded', on ? 'true' : 'false'); };
    b.onclick = function (e) { e.stopPropagation(); open(m.hidden); };
    m.onclick = function (e) { var x = e.target.closest('[data-l]'); if (!x) return; open(false); setLang(x.getAttribute('data-l')); };
    document.addEventListener('click', function (e) { if (!m.hidden && !m.contains(e.target) && e.target !== b) open(false); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !m.hidden) { open(false); b.focus(); } });
  }
  // re-translate what the console (or the chat-free parts of the page) draws later
  var timer = null, pending = [];
  var mo = new MutationObserver(function (list) {
    if (lang === 'en') return;
    list.forEach(function (r) { r.addedNodes.forEach(function (n) { if (n.nodeType === 1 || n.nodeType === 3) pending.push(n.nodeType === 3 ? n.parentElement : n); }); });
    clearTimeout(timer); timer = setTimeout(function () {
      var scopes = pending.filter(function (n) { return n && n.isConnected; }); pending = [];
      if (scopes.length > 40) return translate();
      scopes.forEach(function (sc) { if (!sc.closest || !sc.closest('.cc-box')) translate(sc); });
    }, 120);
  });
  function start() {
    picker();
    mo.observe(document.body, { childList: true, subtree: true });
    if (lang !== 'en') translate();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
  // translate a list of strings (documents: the project charter and plan), using the same cache; returns { english: translation }
  // 📘 fixed values (ratings, horizons, statuses) always get the same words in each language, never the AI's choice of the day
  var TERMS = {"ms": {"High": "Tinggi", "Medium": "Sederhana", "Low": "Rendah", "Very high": "Sangat tinggi", "Not rated": "Belum dinilai", "Short": "Jangka pendek", "Long": "Jangka panjang", "In place": "Telah dilaksanakan", "In progress": "Sedang dijalankan", "Planned": "Dirancang", "Yes": "Ya", "No": "Tidak", "Not applicable": "Tidak berkenaan"}, "id": {"High": "Tinggi", "Medium": "Sedang", "Low": "Rendah", "Very high": "Sangat tinggi", "Not rated": "Belum dinilai", "Short": "Jangka pendek", "Long": "Jangka panjang", "In place": "Sudah berlaku", "In progress": "Sedang berjalan", "Planned": "Direncanakan", "Yes": "Ya", "No": "Tidak", "Not applicable": "Tidak berlaku"}, "ta": {"High": "உயர்", "Medium": "நடுத்தர", "Low": "குறைவு", "Very high": "மிக உயர்", "Not rated": "மதிப்பிடப்படவில்லை", "Short": "குறுகிய காலம்", "Long": "நீண்ட காலம்", "In place": "நடைமுறையில் உள்ளது", "In progress": "செயல்பாட்டில் உள்ளது", "Planned": "திட்டமிடப்பட்டுள்ளது", "Yes": "ஆம்", "No": "இல்லை", "Not applicable": "பொருந்தாது"}, "zh": {"High": "高", "Medium": "中", "Low": "低", "Very high": "非常高", "Not rated": "未评级", "Short": "短期", "Long": "长期", "In place": "已实施", "In progress": "进行中", "Planned": "已规划", "Yes": "是", "No": "否", "Not applicable": "不适用"}, "hi": {"High": "उच्च", "Medium": "मध्यम", "Low": "निम्न", "Very high": "बहुत उच्च", "Not rated": "मूल्यांकन नहीं", "Short": "अल्पकालिक", "Long": "दीर्घकालिक", "In place": "लागू", "In progress": "प्रगति पर", "Planned": "नियोजित", "Yes": "हाँ", "No": "नहीं", "Not applicable": "लागू नहीं"}, "ar": {"High": "مرتفع", "Medium": "متوسط", "Low": "منخفض", "Very high": "مرتفع جداً", "Not rated": "غير مُقيَّم", "Short": "قصير الأجل", "Long": "طويل الأجل", "In place": "مُطبَّقة", "In progress": "قيد التنفيذ", "Planned": "مُخطَّط لها", "Yes": "نعم", "No": "لا", "Not applicable": "لا ينطبق"}, "fa": {"High": "بالا", "Medium": "متوسط", "Low": "پایین", "Very high": "بسیار بالا", "Not rated": "ارزیابی‌نشده", "Short": "کوتاه‌مدت", "Long": "بلندمدت", "In place": "اجراشده", "In progress": "در حال اجرا", "Planned": "برنامه‌ریزی‌شده", "Yes": "بله", "No": "خیر", "Not applicable": "قابل اجرا نیست"}, "vi": {"High": "Cao", "Medium": "Trung bình", "Low": "Thấp", "Very high": "Rất cao", "Not rated": "Chưa đánh giá", "Short": "Ngắn hạn", "Long": "Dài hạn", "In place": "Đã áp dụng", "In progress": "Đang thực hiện", "Planned": "Đã lên kế hoạch", "Yes": "Có", "No": "Không", "Not applicable": "Không áp dụng"}, "th": {"High": "สูง", "Medium": "ปานกลาง", "Low": "ต่ำ", "Very high": "สูงมาก", "Not rated": "ยังไม่ประเมิน", "Short": "ระยะสั้น", "Long": "ระยะยาว", "In place": "ดำเนินการแล้ว", "In progress": "อยู่ระหว่างดำเนินการ", "Planned": "อยู่ในแผน", "Yes": "ใช่", "No": "ไม่ใช่", "Not applicable": "ไม่เกี่ยวข้อง"}, "tl": {"High": "Mataas", "Medium": "Katamtaman", "Low": "Mababa", "Very high": "Napakataas", "Not rated": "Hindi pa nasusuri", "Short": "Maikling panahon", "Long": "Mahabang panahon", "In place": "Ipinatutupad na", "In progress": "Isinasagawa", "Planned": "Nakaplano", "Yes": "Oo", "No": "Hindi", "Not applicable": "Hindi naaangkop"}, "ja": {"High": "高", "Medium": "中", "Low": "低", "Very high": "非常に高い", "Not rated": "未評価", "Short": "短期", "Long": "長期", "In place": "導入済み", "In progress": "進行中", "Planned": "計画中", "Yes": "はい", "No": "いいえ", "Not applicable": "該当なし"}, "ko": {"High": "높음", "Medium": "중간", "Low": "낮음", "Very high": "매우 높음", "Not rated": "미평가", "Short": "단기", "Long": "장기", "In place": "시행 중", "In progress": "추진 중", "Planned": "계획됨", "Yes": "예", "No": "아니요", "Not applicable": "해당 없음"}, "es": {"High": "Alto", "Medium": "Medio", "Low": "Bajo", "Very high": "Muy alto", "Not rated": "Sin calificar", "Short": "Corto plazo", "Long": "Largo plazo", "In place": "Vigente", "In progress": "En curso", "Planned": "Previsto", "Yes": "Sí", "No": "No", "Not applicable": "No aplica"}, "fr": {"High": "Élevé", "Medium": "Moyen", "Low": "Faible", "Very high": "Très élevé", "Not rated": "Non évalué", "Short": "Court terme", "Long": "Long terme", "In place": "En place", "In progress": "En cours", "Planned": "Prévu", "Yes": "Oui", "No": "Non", "Not applicable": "Sans objet"}, "de": {"High": "Hoch", "Medium": "Mittel", "Low": "Gering", "Very high": "Sehr hoch", "Not rated": "Nicht bewertet", "Short": "Kurzfristig", "Long": "Langfristig", "In place": "Eingeführt", "In progress": "In Umsetzung", "Planned": "Geplant", "Yes": "Ja", "No": "Nein", "Not applicable": "Nicht zutreffend"}, "pt": {"High": "Alto", "Medium": "Médio", "Low": "Baixo", "Very high": "Muito alto", "Not rated": "Não avaliado", "Short": "Curto prazo", "Long": "Longo prazo", "In place": "Em vigor", "In progress": "Em curso", "Planned": "Planeado", "Yes": "Sim", "No": "Não", "Not applicable": "Não aplicável"}, "sw": {"High": "Juu", "Medium": "Wastani", "Low": "Chini", "Very high": "Juu sana", "Not rated": "Haijapimwa", "Short": "Muda mfupi", "Long": "Muda mrefu", "In place": "Inatekelezwa", "In progress": "Inaendelea", "Planned": "Imepangwa", "Yes": "Ndiyo", "No": "Hapana", "Not applicable": "Haihusiki"}, "rw": {"High": "Hejuru", "Medium": "Hagati", "Low": "Hasi", "Very high": "Hejuru cyane", "Not rated": "Ntibyasuzumwe", "Short": "Igihe gito", "Long": "Igihe kirekire", "In place": "Birakurikizwa", "In progress": "Birimo gukorwa", "Planned": "Byateganyijwe", "Yes": "Yego", "No": "Oya", "Not applicable": "Ntibireba"}, "km": {"High": "ខ្ពស់", "Medium": "មធ្យម", "Low": "ទាប", "Very high": "ខ្ពស់ណាស់", "Not rated": "មិនទាន់វាយតម្លៃ", "Short": "រយៈពេលខ្លី", "Long": "រយៈពេលវែង", "In place": "កំពុងអនុវត្ត", "In progress": "កំពុងដំណើរការ", "Planned": "បានគ្រោងទុក", "Yes": "បាទ/ចាស", "No": "ទេ", "Not applicable": "មិនពាក់ព័ន្ធ"}};
  // kept in English in every language: acronyms, standard names, scopes and units (CBAM, GHG, GRI 305-1, ISO 14001, IFRS S2, Scope 1, tCO2e…)
  var KEEP_EN = /^(?:Scope\s*[123](?:\s*(?:,|and|&)\s*[123])*|[kt]?CO2e?|kgCO2e|tCO2e|MWh|kWh|GJ|m3|[A-Z][A-Za-z]*[A-Z0-9][A-Za-z0-9]*(?:[\s\-\/.:][A-Z0-9][A-Za-z0-9\-]*)*|ISO\s?\d+(?:[:\-]\d+)?)$/;
  function term(t, l) { var d = TERMS[l]; t = String(t || '').trim(); return d && d[t] != null ? d[t] : d && d[t.charAt(0).toUpperCase() + t.slice(1).toLowerCase()] != null ? d[t.charAt(0).toUpperCase() + t.slice(1).toLowerCase()] : null; }
  function strings(list, l, toEnglish) {   // toEnglish: project data written in another language, put back into English
    l = l || lang; if ((l === 'en' && !toEnglish) || !BY[l]) return Promise.resolve({});
    var cache = cacheOf(l), need = [], out = {};
    list.forEach(function (t) { t = String(t || '').trim(); if (!t || SKIP_TEXT.test(t) || !/\p{L}/u.test(t)) return; if (!toEnglish && KEEP_EN.test(t)) { out[t] = t; return; } var tm = !toEnglish && term(t, l); if (tm) { out[t] = tm; return; } if (cache[t] != null) out[t] = cache[t]; else if (need.indexOf(t) < 0) need.push(t); });
    var batches = []; for (var i = 0; i < need.length; i += 25) batches.push(need.slice(i, i + 25));
    // three batches at a time
    return Promise.all([0, 1, 2].map(function (start) { var chain = Promise.resolve(); for (var k = start; k < batches.length; k += 3) (function (kk) { chain = chain.then(function () { return run1(kk); }); })(k); return chain; }))
      .then(function () { saveCache(l); return out; });
    function run1(k) { return fetch(API, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ mode: 'i18n', lang: l, strings: batches[k] }) })
      .then(function (r) { return r.json().then(function (j) { if (!r.ok) throw new Error(j.error || 'Translation unavailable'); return j; }); })
      .then(function (j) { Object.keys(j.map || {}).forEach(function (x) { cache[x] = out[x] = fixNames(l, j.map[x]); }); }); }
  }
  window.ChampI18n = { term: term, keepEn: function (t) { return KEEP_EN.test(String(t || '').trim()); }, rtl: function (l) { return /^(ar|fa|ur|he|ps|ckb)$/.test(l || lang); }, fixNames: fixNames, set: setLang, get: function () { return lang; }, langs: LANGS, strings: strings, cached: function (t, l) { l = l || lang; if (l === 'en') return t; if (KEEP_EN.test(String(t || '').trim())) return t; var tm = term(t, l); if (tm) return tm; var c = cacheOf(l)[String(t || '').trim()]; return c == null ? null : c; }, name: function (l) { return (BY[l || lang] || BY.en)[1]; } };
})();
