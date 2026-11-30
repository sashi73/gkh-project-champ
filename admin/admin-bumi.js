/* GKH Project Champ: 🌍 Bumi, the ESG audit lead. One Bumi appears; the rest of the team works behind the scenes.
   Summoned by the 🌍 Bumi button (ESG pages), by typing or saying "Bumi" / "Bhoomi" / "Summon Bumi" / "Call Bumi" / "Open Bumi" in Ask Champ,
   or by typing "bumi" anywhere outside a text box. She rises in, breathes and sways, talks (aloud too, unless muted) and leaves with ✕ or Esc.
   Which Bumi: the console language decides (Tamil → the Indian Bumi, Chinese → the East Asian Bumi …); English → any of the eight.
   The renders are assets/bumi/bumi-<id>.webp (cut out from the designs); a Bumi without a render yet is stood in for by one that has.
   Optional frames per Bumi: talk (mouth open) and blink (eyes closed), the same size and pose as the render: then she really talks and blinks. */
(function () {
  var M = window.MBS = window.MBS || {};
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  // the eight Bumi; img: the render's file name (empty until it is made); talk / blink: the extra frames, when there are some. Malay / Indonesian is the lead.
  var BUMI = [
    { id: 'malay', label: 'Malay / Indonesian', lead: true, img: '' },
    { id: 'indian', label: 'Indian', img: ['bumi-indian.webp', 'bumi-indian2.webp'] },
    { id: 'european', label: 'European', img: 'bumi-european.webp' },
    { id: 'eastasian', label: 'Chinese / East Asian', img: '' },
    { id: 'african', label: 'African', img: '' },
    { id: 'persian', label: 'Persian', img: '' },
    { id: 'latin', label: 'South American', img: '' },
    { id: 'inuit', label: 'Inuit', img: '' }
  ];
  var LANG = { ms: 'malay', id: 'malay', th: 'malay', vi: 'malay', tl: 'malay', ta: 'indian', hi: 'indian', zh: 'eastasian', ja: 'eastasian', ko: 'eastasian', fa: 'persian', ar: 'persian', es: 'latin', pt: 'latin', sw: 'african', fr: 'european', de: 'european' };
  var BASE = '../assets/bumi/';
  var ready = function () { return BUMI.filter(function (b) { return b.img && b.img.length; }); };
  var srcOf = function (b) { var f = Array.isArray(b.img) ? b.img[Math.floor(Math.random() * b.img.length)] : b.img; return BASE + f; };
  // the console language → her Bumi; English (and others) → any Bumi with a render, not the same one twice running
  function pick(l, last) {
    var R = ready(), b = LANG[l] && BUMI.filter(function (x) { return x.id === LANG[l]; })[0];
    if (b && b.img) return b;
    var pool = R.filter(function (x) { return x.id !== last; }); return (pool.length ? pool : R)[Math.floor(Math.random() * (pool.length || R.length))];
  }
  var S = { el: null, who: null, last: '', typing: 0 };
  var CALL = /^\s*(?:(?:hey|hi|hello|ok|okay)\s*,?\s*)?(?:(?:summon|open|call|bring|show|get)\s+(?:up\s+)?)?(?:bumi|bhoomi|bhumi|boomi)\s*[.!?]*\s*$/i;
  function isCall(q) { return CALL.test(String(q || '')); }
  function lang() { return String((window.ChampI18n && window.ChampI18n.get && window.ChampI18n.get()) || 'en').slice(0, 2); }
  var muted = function () { try { return localStorage.getItem('champ-bumi-mute') === '1'; } catch (e) { return false; } };

  // what she says on arrival: in the console language where there is one, else English
  function hello(ctx) {
    var org = ctx && ctx.org;
    var T = {
      en: 'Hi, I\'m Bumi, your ESG audit lead. My team and I are working behind the scenes' + (org ? ' on ' + org : '') + ': we comb through every figure and check it against the evidence in the Sustainability Vault. Where a number has nothing behind it, I\'ll let the responsible consultant know. What shall we look at first?',
      ms: 'Hai, saya Bumi, ketua audit ESG anda. Saya dan pasukan saya sedang bekerja di belakang tabir' + (org ? ' untuk ' + org : '') + ': kami semak setiap angka dengan bukti dalam Sustainability Vault. Jika sesuatu angka tiada bukti, saya akan maklumkan perunding yang bertanggungjawab. Apa yang patut kita semak dahulu?',
      id: 'Halo, saya Bumi, pemimpin audit ESG Anda. Saya dan tim saya bekerja di balik layar' + (org ? ' untuk ' + org : '') + ': kami memeriksa setiap angka dengan bukti di Sustainability Vault. Jika sebuah angka tidak ada buktinya, saya akan memberi tahu konsultan yang bertanggung jawab. Apa yang perlu kita periksa dulu?',
      ta: 'வணக்கம், நான் பூமி, உங்கள் ESG தணிக்கைத் தலைவர். நானும் என் குழுவும் பின்னணியில் வேலை செய்கிறோம்' + (org ? ' (' + org + ')' : '') + ': ஒவ்வொரு எண்ணையும் Sustainability Vault-இல் உள்ள சான்றுகளுடன் சரிபார்க்கிறோம். சான்று இல்லாத எண் இருந்தால், பொறுப்பான ஆலோசகருக்குத் தெரிவிப்பேன். முதலில் எதைப் பார்க்கலாம்?',
      zh: '你好，我是 Bumi，你的 ESG 审计负责人。我和我的团队正在幕后工作' + (org ? '（' + org + '）' : '') + '：我们会把每一个数字与 Sustainability Vault 里的证据逐一核对。如果某个数字没有证据支持，我会通知负责的顾问。我们先看哪里？',
      es: 'Hola, soy Bumi, tu líder de auditoría ESG. Mi equipo y yo trabajamos entre bastidores' + (org ? ' en ' + org : '') + ': revisamos cada cifra y la comparamos con la evidencia del Sustainability Vault. Si una cifra no tiene respaldo, aviso al consultor responsable. ¿Por dónde empezamos?'
    };
    return T[lang()] || T.en;
  }

  function css() {
    if (document.getElementById('bumiCss')) return;
    var st = document.createElement('style'); st.id = 'bumiCss';
    st.textContent =
      '.bumi{position:fixed;right:26px;bottom:84px;z-index:9000;display:flex;align-items:flex-end;gap:12px;pointer-events:none;font-family:inherit}.bumi *{box-sizing:border-box}.bumi>*{pointer-events:auto}' +
      '.bumi-av{width:124px;flex:0 0 auto;position:relative;cursor:pointer}.bumi-av img{width:100%;height:auto;display:block;position:relative;z-index:1;transform-origin:50% 100%;filter:drop-shadow(0 14px 16px rgba(20,40,90,.22))}' +
      '.bumi-av .bumi-fr{position:absolute;left:0;top:0;opacity:0;pointer-events:none}.bumi-av .bumi-fr.on{opacity:1}.bumi-av:before{content:"";position:absolute;left:12%;right:12%;bottom:-6px;height:18px;border-radius:50%;background:radial-gradient(closest-side,rgba(15,30,70,.32),transparent);z-index:0}' +
      // a soft halo that breathes while she talks
      '.bumi-av:after{content:"";position:absolute;left:50%;top:38%;width:150%;aspect-ratio:1;transform:translate(-50%,-50%) scale(.6);border-radius:50%;background:radial-gradient(closest-side,rgba(124,193,82,.35),rgba(111,168,255,.18) 55%,transparent);opacity:0;transition:opacity .4s;z-index:0}' +
      '.bumi.talking .bumi-av:after{opacity:1;animation:bumiHalo 1.4s ease-in-out infinite}@keyframes bumiHalo{0%,100%{transform:translate(-50%,-50%) scale(.62)}50%{transform:translate(-50%,-50%) scale(.72)}}' +
      '.bumi-in .bumi-av img{animation:bumiRise 1s cubic-bezier(.2,.9,.25,1.15) both}.bumi-in .bumi-say{animation:bumiFade .5s .6s both}' +
      '.bumi-idle .bumi-av img{animation:bumiBreathe 3.6s ease-in-out infinite}.bumi-idle.talking .bumi-av img{animation:bumiChat .9s ease-in-out infinite}' +
      '.bumi-out .bumi-av img{animation:bumiSink .5s ease-in both}.bumi-out .bumi-say{animation:bumiFadeOut .3s both}' +
      '@keyframes bumiRise{0%{transform:translateY(180px) scale(.3,.3);opacity:0}45%{transform:translateY(-22px) scale(.94,1.08);opacity:1}62%{transform:translateY(4px) scale(1.07,.92)}78%{transform:translateY(-6px) scale(.98,1.03)}100%{transform:none}}' +
      '@keyframes bumiSink{0%{transform:none;opacity:1}30%{transform:translateY(-12px) scale(.96,1.05)}100%{transform:translateY(180px) scale(.3);opacity:0}}' +
      '@keyframes bumiBreathe{0%,100%{transform:scale(1,1) rotate(0)}30%{transform:scale(1.012,.988) rotate(-.6deg)}60%{transform:scale(.992,1.014) rotate(.7deg)}}' +
      '@keyframes bumiChat{0%,100%{transform:scale(1,1) rotate(-.8deg)}25%{transform:scale(1.02,.975) rotate(0)}50%{transform:scale(.99,1.02) rotate(.9deg)}75%{transform:scale(1.015,.985) rotate(0)}}' +
      '@keyframes bumiFade{from{opacity:0;transform:translateY(8px) scale(.96)}to{opacity:1;transform:none}}@keyframes bumiFadeOut{to{opacity:0;transform:translateY(6px)}}' +
      // leaves and petals bursting out as she arrives
      '.bumi-fx{position:absolute;left:50%;top:42%;width:0;height:0;pointer-events:none;z-index:2}.bumi-fx i{position:absolute;width:12px;height:12px;margin:-6px;border-radius:60% 0;opacity:0;animation:bumiBurst 1.2s .4s ease-out both}' +
      '@keyframes bumiBurst{0%{opacity:0;transform:translate(0,0) scale(.3) rotate(0)}20%{opacity:1}100%{opacity:0;transform:translate(var(--x),var(--y)) scale(1) rotate(220deg)}}' +
      // the speech bubble
      '.bumi-say{position:relative;width:min(330px,calc(100vw - 170px));background:#fff;color:#1B2A3A;border-radius:22px;padding:12px 14px 10px;margin-bottom:78px;box-shadow:0 10px 28px rgba(20,40,90,.2),0 0 0 1.5px rgba(40,90,170,.16);transform-origin:100% 80%}' +
      '.bumi-say:before{content:"";position:absolute;right:-14px;bottom:22px;width:24px;height:20px;background:#fff;clip-path:polygon(0 0,100% 55%,0 100%);filter:drop-shadow(1.5px 0 0 rgba(40,90,170,.16))}.bumi-say:after{content:"";position:absolute;right:-30px;bottom:12px;width:9px;height:9px;border-radius:50%;background:#fff;box-shadow:0 0 0 1.5px rgba(40,90,170,.16)}'+
      '.bumi.talking .bumi-say{animation:bumiPop .35s cubic-bezier(.2,.9,.3,1.3)}@keyframes bumiPop{0%{transform:scale(.85);opacity:.4}100%{transform:none;opacity:1}}' +
      '.bumi-hd{display:flex;align-items:center;gap:8px;margin:0 0 6px}.bumi-hd b{font-size:14px;color:#1D4F85}.bumi-hd small{color:#6B7A8C;font-size:12px}.bumi-hd .sp{flex:1}' +
      '.bumi-wave{display:inline-flex;gap:2px;align-items:center;height:14px;opacity:0;transition:opacity .3s}.bumi.talking .bumi-wave{opacity:1}.bumi-wave i{width:3px;height:4px;border-radius:2px;background:#4CA860;animation:bumiBar .7s ease-in-out infinite}' +
      '.bumi-wave i:nth-child(2){animation-delay:.12s}.bumi-wave i:nth-child(3){animation-delay:.24s}.bumi-wave i:nth-child(4){animation-delay:.36s}@keyframes bumiBar{0%,100%{height:4px}50%{height:13px}}' +
      '.bumi-x,.bumi-snd{border:0;background:#EEF4FB;color:#1D4F85;width:30px;height:30px;border-radius:50%;cursor:pointer;font-size:14px;display:grid;place-items:center}.bumi-x:hover,.bumi-snd:hover{background:#DCE9F7}.bumi-x:focus-visible,.bumi-snd:focus-visible{outline:2px solid #1D4F85;outline-offset:2px}' +
      '.bumi-t{font-size:14px;line-height:1.5;margin:0;min-height:3em;max-height:46vh;overflow:auto;white-space:pre-wrap}.bumi-t .cur{display:inline-block;width:2px;height:1em;background:#1D4F85;vertical-align:-2px;margin-left:1px;animation:bumiCur .8s steps(1) infinite}@keyframes bumiCur{50%{opacity:0}}' +
      '.bumi-team{display:flex;align-items:center;gap:8px;margin-top:10px;padding-top:8px;border-top:1px dashed #D7E3F0;font-size:12px;color:#6B7A8C}.bumi-team span{display:flex;padding-left:6px}.bumi-team span i{width:24px;height:24px;border-radius:50%;margin-left:-6px;border:2px solid #fff;overflow:hidden;background:#EAF2FC;display:block}.bumi-team span i img{width:44px;margin:-1px 0 0 -10px}.bumi-team span i.bumi-more{display:grid;place-items:center;font-size:10px;font-weight:700;color:#1D4F85;background:#DCE9F7}' +
      '@media (max-width:640px){.bumi{right:8px;bottom:84px;flex-direction:column;align-items:flex-end}.bumi-say{margin:0 0 4px;width:calc(100vw - 24px)}.bumi-say:before,.bumi-say:after{display:none}.bumi-av{width:96px}}' +
      '@media (prefers-reduced-motion:reduce){.bumi *,.bumi *:before,.bumi *:after{animation-duration:.01ms!important;animation-iteration-count:1!important}}';
    document.head.appendChild(st);
  }

  function stopVoice() { try { if (window.speechSynthesis) speechSynthesis.cancel(); } catch (e) {} }
  // a friendly voice in her language (a female voice where the computer has one)
  function voiceFor(l) {
    var V = (window.speechSynthesis && speechSynthesis.getVoices()) || [];
    var mine = V.filter(function (v) { return String(v.lang || '').toLowerCase().indexOf(l) === 0; });
    return mine.filter(function (v) { return /female|woman|samantha|zira|aria|jenny|libby|natasha|siti|kalpana|veena|google uk english female|tingting|xiaoxiao|helena|paulina|sonia|neerja/i.test(v.name); })[0] || mine[0] || null;
  }
  function speak(text) {
    stopVoice(); if (muted() || !window.speechSynthesis || !window.SpeechSynthesisUtterance) return false;
    var l = lang(), u = new SpeechSynthesisUtterance(text), v = voiceFor(l);
    if (!v && l !== 'en') return false;   // no voice for that language on this computer: she types only
    if (v) u.voice = v; u.lang = v ? v.lang : 'en-AU'; u.rate = 1.02; u.pitch = 1.15;
    u.onstart = function () { if (S.el) S.el.classList.add('talking'); };
    u.onend = u.onerror = function () { if (S.el && !S.typing) S.el.classList.remove('talking'); };
    try { speechSynthesis.speak(u); } catch (e) { return false; }
    return true;
  }
  // she types her words out (she sways and the halo glows while she talks)
  function say(text) {
    if (!S.el) return; var t = S.el.querySelector('.bumi-t'), i = 0, gen = ++S.typing;
    S.el.classList.add('talking'); var voiced = speak(text);
    (function step() {
      if (!S.el || gen !== S.typing) return;
      i = Math.min(text.length, i + (text.charCodeAt(i) > 0x2E80 ? 1 : 2));
      t.innerHTML = esc(text.slice(0, i)) + '<span class="cur"></span>';
      if (i < text.length) setTimeout(step, 22);
      else { t.innerHTML = esc(text); S.typing = 0; if (!voiced || !window.speechSynthesis || !speechSynthesis.speaking) S.el.classList.remove('talking'); }
    })();
  }

  function show(ctx) {
    ctx = ctx || {}; css();
    if (S.el) { S.el.classList.remove('bumi-out'); say(hello(ctx)); S.el.querySelector('.bumi-x').focus(); return; }   // already here: she greets again
    var who = S.who = pick(lang(), S.last); if (!who) return; S.last = who.id;
    var team = ready().filter(function (b) { return b.id !== who.id; }).slice(0, 4), more = BUMI.length - 1 - team.length;
    var fx = ''; for (var k = 0; k < 16; k++) { var a = k / 16 * Math.PI * 2, r = 62 + (k % 3) * 16; fx += '<i style="--x:' + Math.round(Math.cos(a) * r) + 'px;--y:' + Math.round(Math.sin(a) * r - 30) + 'px;background:' + ['#7CC152', '#FFD23F', '#6FA8FF', '#FFFFFF', '#FF9EC4'][k % 5] + (k % 2 ? ';border-radius:50%;width:9px;height:9px' : '') + '"></i>'; }
    var el = S.el = document.createElement('div'); el.className = 'bumi bumi-in'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'Bumi, your ESG audit lead');
    el.innerHTML = '<div class="bumi-say"><div class="bumi-hd"><b>Bumi</b><small>ESG audit lead</small><span class="bumi-wave" aria-hidden="true"><i></i><i></i><i></i><i></i></span><span class="sp"></span>' +
      '<button type="button" class="bumi-snd" title="' + (muted() ? 'Let Bumi speak aloud' : 'Mute Bumi') + '" aria-label="' + (muted() ? 'Turn Bumi\'s voice on' : 'Mute Bumi') + '">' + (muted() ? '🔇' : '🔊') + '</button>' +
      '<button type="button" class="bumi-x" title="Send Bumi away (Esc)" aria-label="Close Bumi">✕</button></div>' +
      '<p class="bumi-t" aria-live="polite"></p>' +
      '<div class="bumi-team"><span>' + team.map(function (b) { return '<i title="' + esc(b.label) + ' Bumi"><img src="' + srcOf(b) + '" alt=""></i>'; }).join('') + (more > 0 ? '<i class="bumi-more" title="' + more + ' more Bumi">+' + more + '</i>' : '') + '</span>The Bumi team is working with me</div></div>' +
      '<div class="bumi-av" title="Tap to hear Bumi again"><div class="bumi-fx">' + fx + '</div><img class="bumi-f0" src="' + srcOf(who) + '" alt="Bumi, the ' + esc(who.label) + ' Bumi">' +
      (who.talk ? '<img class="bumi-fr bumi-ftalk" src="' + BASE + who.talk + '" alt="">' : '') + (who.blink ? '<img class="bumi-fr bumi-fblink" src="' + BASE + who.blink + '" alt="">' : '') + '</div>';
    document.body.appendChild(el); frames(el);
    setTimeout(function () { if (S.el === el) { el.classList.remove('bumi-in'); el.classList.add('bumi-idle'); } }, 1150);
    el.querySelector('.bumi-x').onclick = hide;
    el.querySelector('.bumi-snd').onclick = function () { var m = !muted(); try { localStorage.setItem('champ-bumi-mute', m ? '1' : '0'); } catch (e) {} this.textContent = m ? '🔇' : '🔊'; this.title = m ? 'Let Bumi speak aloud' : 'Mute Bumi'; this.setAttribute('aria-label', m ? 'Turn Bumi\'s voice on' : 'Mute Bumi'); if (m) { stopVoice(); if (!S.typing) el.classList.remove('talking'); } };
    el.querySelector('.bumi-av').onclick = function () { say(hello(ctx)); };   // tap her to hear her again
    setTimeout(function () { if (S.el === el) say(hello(ctx)); }, 700);
    setTimeout(function () { var x = el.querySelector('.bumi-x'); if (x) x.focus({ preventScroll: true }); }, 750);
  }
  // with frames: she opens her mouth in turn while talking, and blinks every few seconds
  function frames(el) {
    var tk = el.querySelector('.bumi-ftalk'), bl = el.querySelector('.bumi-fblink'); if (!tk && !bl) return;
    var t = setInterval(function () { if (!el.parentNode) return clearInterval(t); if (tk) tk.classList.toggle('on', el.classList.contains('talking') && Math.random() > 0.35); }, 140);
    var b = function () { if (!el.parentNode || !bl) return; bl.classList.add('on'); setTimeout(function () { bl.classList.remove('on'); }, 130); setTimeout(b, 2600 + Math.random() * 3400); }; setTimeout(b, 2400);
  }
  function hide() {
    var el = S.el; if (!el) return; S.el = null; S.typing = 0; stopVoice();
    el.classList.remove('bumi-in', 'bumi-idle', 'talking'); el.classList.add('bumi-out');
    setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, 520);
  }
  // Esc sends her away; typing "bumi" (or "bhoomi") outside a text box calls her
  var buf = '';
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && S.el) { hide(); return; }
    var t = e.target, typing = t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName));
    if (typing || e.ctrlKey || e.metaKey || e.altKey || !e.key || e.key.length !== 1) return;
    buf = (buf + e.key.toLowerCase()).slice(-8);
    if (/(bumi|bhoomi|bhumi)$/.test(buf)) { buf = ''; show(pageCtx()); }
  });
  // on an ESG report, she knows which organisation she is auditing
  function pageCtx() { var st = M.esg && M.esg.state && M.esg.state(), e = st && st.e; return /^#esg\//.test(location.hash) && e ? { org: (e.org || {}).name || '', id: e.id } : {}; }

  // 🧑‍💼 who Bumi can send sticky notes to on a report: its consultants with an email (their sign-in), by area; other stakeholders stay general
  function team(id) {
    return M.api('esgCtlGet', { id: id }).then(function (r) {
      var C = (r.con || []).filter(function (x) { return x.email; }), by = {};
      C.forEach(function (x) { (x.areas || []).forEach(function (a) { (by[a] = by[a] || []).push(x); }); });
      return { people: C, byArea: by, noEmail: (r.con || []).filter(function (x) { return !x.email; }).map(function (x) { return x.name; }) };
    });
  }
  M.bumi = { team: team, show: function (ctx) { show(ctx || pageCtx()); }, hide: hide, isCall: isCall, open: function () { return !!S.el; }, list: BUMI, pick: function (l) { return pick(l || lang(), ''); } };
})();
