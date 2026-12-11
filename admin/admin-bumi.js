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
    { id: 'malay', label: 'Malay / Indonesian', lead: true, img: 'bumi-malay.webp' },
    { id: 'indian', label: 'Indian', img: ['bumi-indian.webp', 'bumi-indian2.webp'] },
    { id: 'european', label: 'European', img: 'bumi-european.webp' },
    { id: 'eastasian', label: 'Chinese / East Asian', img: 'bumi-eastasian.webp' },
    { id: 'african', label: 'African', img: 'bumi-african.webp' },
    { id: 'persian', label: 'Persian', img: 'bumi-persian.webp' },
    { id: 'latin', label: 'South American', img: 'bumi-latin.webp' },
    { id: 'inuit', label: 'Inuit', img: '' }
  ];
  var LANG = { ms: 'malay', id: 'malay', th: 'malay', vi: 'malay', tl: 'malay', ta: 'indian', hi: 'indian', zh: 'eastasian', ja: 'eastasian', ko: 'eastasian', fa: 'persian', ar: 'persian', es: 'latin', pt: 'latin', sw: 'african', fr: 'european', de: 'european' };
  var BASE = '../assets/bumi/';
  var ready = function () { return BUMI.filter(function (b) { return b.img && b.img.length; }); };
  var srcOf = function (b) { var f = Array.isArray(b.img) ? b.img[Math.floor(Math.random() * b.img.length)] : b.img; return BASE + f; };
  // the console language → her Bumi; English → any Bumi with a render, not the same one twice running.
  // A language with its own Bumi never shows a different one: if that render is not ready, it returns null.
  function pick(l, last) {
    var R = ready(), b = LANG[l] && BUMI.filter(function (x) { return x.id === LANG[l]; })[0];
    if (b) return b.img ? b : null;
    var pool = R.filter(function (x) { return x.id !== last; }); return (pool.length ? pool : R)[Math.floor(Math.random() * (pool.length || R.length))];
  }
  // a soft whoosh, synthesised (no file needed): filtered noise that sweeps up and fades
  function whoosh() {
    if (muted()) return;
    try {
      var AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
      var c = whoosh.c = whoosh.c || new AC(); if (c.state === 'suspended') c.resume();
      var n = Math.floor(c.sampleRate * 0.55), buf = c.createBuffer(1, n, c.sampleRate), d = buf.getChannelData(0);
      for (var i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.sin(Math.PI * i / n);
      var src = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(), t = c.currentTime;
      src.buffer = buf; f.type = 'bandpass'; f.Q.value = 1.4;
      f.frequency.setValueAtTime(350, t); f.frequency.exponentialRampToValueAtTime(2600, t + 0.45);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.22, t + 0.15); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.55);
      src.connect(f); f.connect(g); g.connect(c.destination); src.start(t);
    } catch (e) {}
  }
  // how she arrives, chosen at random: rising from the lake, a leaf drifting in, or a raindrop landing
  var ENTRIES = ['rise', 'leaf', 'drop', 'lake'];
  var S = { el: null, who: null, last: '', typing: 0 };
  var CALL = /^\s*(?:(?:hey|hi|hello|ok|okay)\s*,?\s*)?(?:(?:summon|open|call|bring|show|get)\s+(?:up\s+)?)?(?:bumi|bhoomi|bhumi|boomi)\s*[.!?]*\s*$/i;
  function isCall(q) { return CALL.test(String(q || '')); }
  function lang() { return String((window.ChampI18n && window.ChampI18n.get && window.ChampI18n.get()) || 'en').slice(0, 2); }
  var muted = function () { try { return localStorage.getItem('champ-bumi-mute') === '1'; } catch (e) { return false; } };

  // what she says on arrival: in the console language where there is one, else English
  function hello(ctx) {
    var org = ctx && ctx.org;
    var T = {
      en: 'Hi, I\'m Bumi, your ESG audit lead, and these are my friends. My team and I are working behind the scenes' + (org ? ' on ' + org : '') + ': we comb through every figure and check it against the evidence in the Sustainability Vault. Where a number has nothing behind it, I\'ll let the responsible consultant know. What shall we look at first?',
      ms: 'Hai, saya Bumi, ketua audit ESG anda, dan ini kawan-kawan saya. Saya dan pasukan saya sedang bekerja di belakang tabir' + (org ? ' untuk ' + org : '') + ': kami semak setiap angka dengan bukti dalam Sustainability Vault. Jika sesuatu angka tiada bukti, saya akan maklumkan perunding yang bertanggungjawab. Apa yang patut kita semak dahulu?',
      id: 'Halo, saya Bumi, pemimpin audit ESG Anda. Saya dan tim saya bekerja di balik layar' + (org ? ' untuk ' + org : '') + ': kami memeriksa setiap angka dengan bukti di Sustainability Vault. Jika sebuah angka tidak ada buktinya, saya akan memberi tahu konsultan yang bertanggung jawab. Apa yang perlu kita periksa dulu?',
      ta: 'வணக்கம், நான் பூமி, உங்கள் ESG தணிக்கைத் தலைவர். நானும் என் குழுவும் பின்னணியில் வேலை செய்கிறோம்' + (org ? ' (' + org + ')' : '') + ': ஒவ்வொரு எண்ணையும் Sustainability Vault-இல் உள்ள சான்றுகளுடன் சரிபார்க்கிறோம். சான்று இல்லாத எண் இருந்தால், பொறுப்பான ஆலோசகருக்குத் தெரிவிப்பேன். முதலில் எதைப் பார்க்கலாம்?',
      zh: '你好，我是 Bumi，你的 ESG 审计负责人。我和我的团队正在幕后工作' + (org ? '（' + org + '）' : '') + '：我们会把每一个数字与 Sustainability Vault 里的证据逐一核对。如果某个数字没有证据支持，我会通知负责的顾问。我们先看哪里？',
      es: 'Hola, soy Bumi, tu líder de auditoría ESG. Mi equipo y yo trabajamos entre bastidores' + (org ? ' en ' + org : '') + ': revisamos cada cifra y la comparamos con la evidencia del Sustainability Vault. Si una cifra no tiene respaldo, aviso al consultor responsable. ¿Por dónde empezamos?'
    };
    hello.ready = !!T[lang()] && lang() !== 'en'; return T[lang()] || T.en;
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
      '.bumi-in .bumi-av img{animation:bumiRise .6s cubic-bezier(.2,.9,.25,1.15) both}.bumi-in .bumi-say{animation:bumiFade .4s .35s both}' +
      '.bumi-in-leaf .bumi-av img{animation:bumiLeaf .65s cubic-bezier(.2,.8,.3,1) both}.bumi-in-drop .bumi-av img{animation:bumiDrop .55s cubic-bezier(.3,.7,.3,1.2) both}.bumi-in-lake .bumi-av img{animation:bumiLake .6s cubic-bezier(.2,.9,.3,1) both}' +
      '@keyframes bumiLeaf{0%{transform:translate(-140px,-260px) rotate(-150deg) scale(.4);opacity:0}55%{opacity:1}80%{transform:translate(8px,6px) rotate(10deg) scale(1.02)}100%{transform:none;opacity:1}}' +
      '@keyframes bumiDrop{0%{transform:translateY(-160px) scale(.25,.5);opacity:0}50%{transform:translateY(4px) scale(1.06,.92);opacity:1}75%{transform:translateY(-4px) scale(.98,1.03)}100%{transform:none}}' +
      '@keyframes bumiLake{0%{transform:translateY(190px) scaleY(.55);opacity:0;filter:blur(3px)}60%{transform:translateY(-10px) scale(1.03,.98);opacity:1;filter:none}100%{transform:none}}' +
      '.bumi-av{cursor:grab;touch-action:none}.bumi-av.dragging,.bumi.dragging .bumi-hd{cursor:grabbing}.bumi-hd{cursor:grab;touch-action:none;user-select:none}.bumi img{-webkit-user-drag:none;user-select:none}' +
      // Champ steps aside while Bumi is out
      'body.bumi-on #cgBtn,body.bumi-on #cgPanel,body.bumi-on #cgLayer{visibility:hidden!important;pointer-events:none!important}' +
      // her friends: small Bumi that pop out around her and merge into her on arrival, and dash across the screen while she works
      '.bumi-pals{position:absolute;left:50%;top:45%;width:0;height:0;z-index:3;pointer-events:none}.bumi-pals i{position:absolute;width:44px;margin:-26px 0 0 -22px;opacity:0;animation:bumiPal 1.9s cubic-bezier(.3,.8,.3,1) both}.bumi-pals img{width:100%;display:block;filter:drop-shadow(0 4px 5px rgba(20,40,90,.25))}' +
      '@keyframes bumiPal{0%{opacity:0;transform:scale(.2)}18%{opacity:1;transform:translate(var(--x),var(--y)) scale(1.1)}30%,62%{opacity:1;transform:translate(var(--x),var(--y)) scale(1) rotate(-6deg)}46%{transform:translate(var(--x),calc(var(--y) - 8px)) rotate(6deg)}100%{opacity:0;transform:translate(0,0) scale(.15)}}' +
      '.bumi-run{position:fixed;left:0;z-index:8999;width:54px;pointer-events:none;animation:bumiRun 2.2s linear both}.bumi-run img{width:100%;display:block;animation:bumiHop .28s ease-in-out infinite alternate;filter:drop-shadow(0 5px 5px rgba(20,40,90,.25))}.bumi-run i{position:absolute;right:-6px;top:40%;font-style:normal;font-size:18px}' +
      '@keyframes bumiRun{0%{transform:translateX(-80px)}100%{transform:translateX(calc(100vw + 80px))}}@keyframes bumiHop{from{transform:translateY(0) rotate(-5deg)}to{transform:translateY(-10px) rotate(5deg)}}' +
      '.bumi.working .bumi-av img{animation:bumiChat .5s ease-in-out infinite}.bumi.working .bumi-menu{opacity:.5;pointer-events:none}' +
      // the role menu, in the bubble
      '.bumi-menu{display:flex;flex-wrap:wrap;gap:6px;margin:8px 0 0}.bumi-btn{border:1px solid #C9DBEF;background:#F5F9FD;color:#1D4F85;border-radius:999px;padding:5px 11px;font-size:12.5px;cursor:pointer;font-family:inherit}.bumi-btn:hover{background:#E4EEF9}.bumi-btn:focus-visible{outline:2px solid #1D4F85;outline-offset:2px}' +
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
      '@media (prefers-reduced-motion:reduce){.bumi-run,.bumi-pals{display:none}.bumi *,.bumi *:before,.bumi *:after{animation-duration:.01ms!important;animation-iteration-count:1!important}}';
    document.head.appendChild(st);
  }

  // 🌐 everything she says is in the console language: her words are written in English and translated (the same translator as Champ)
  function tr(text) {
    var l = lang(); if (l === 'en' || !(window.ChampI18n && window.ChampI18n.strings)) return Promise.resolve(text);
    return window.ChampI18n.strings([text], l).then(function (m) { return (m && m[String(text).trim()]) || text; }).catch(function () { return text; });
  }
  // 🔊 her voice: the computer's own voice when it has one for the console language (free, instant);
  //  for a language it has no voice for (Malay, Tamil …), or if that voice fails, Azure's female voice (the same service as Champ's voice),
  //  read in short parts so she starts at once. Kinyarwanda has no voice anywhere yet, so she writes only.
  var VA = { audio: null, n: 0 }, NOVOICE = { rw: 1 };
  function stopVoice() { VA.n++; if (VA.audio) { try { VA.audio.pause(); } catch (e) {} VA.audio = null; } try { if (window.speechSynthesis) speechSynthesis.cancel(); } catch (e) {} }
  function parts(text) {
    var out = [], cur = ''; String(text).replace(/\s+/g, ' ').trim().replace(/([^0-9][.!?…。！？])\s*/g, '$1\n').split('\n').forEach(function (sn) {
      sn = sn.trim(); if (!sn) return;
      while (sn.length > 380) { var cut = sn.lastIndexOf(', ', 380); cut = cut > 120 ? cut + 1 : 380; if (cur) { out.push(cur); cur = ''; } out.push(sn.slice(0, cut).trim()); sn = sn.slice(cut).trim(); }
      if ((cur + ' ' + sn).trim().length > 380) { if (cur) out.push(cur); cur = sn; } else cur = (cur + ' ' + sn).trim(); });
    if (cur) out.push(cur); return out.slice(0, 30);
  }
  function voiceFor(l) {
    var V = (window.speechSynthesis && speechSynthesis.getVoices()) || [];
    var mine = V.filter(function (v) { return String(v.lang || '').toLowerCase().indexOf(l) === 0; });
    return mine.filter(function (v) { return /female|woman|samantha|zira|aria|jenny|libby|natasha|siti|kalpana|veena|google uk english female|tingting|xiaoxiao|helena|paulina|sonia|neerja|yasmin|gadis|pallavi/i.test(v.name); })[0] || mine[0] || null;
  }
  function talking(on) { if (S.el) { if (on) S.el.classList.add('talking'); else if (!S.typing) S.el.classList.remove('talking'); } }
  function browserSpeak(text, n, v, onFail) {   // the computer's own voice v
    if (n !== VA.n) return;
    var u = new SpeechSynthesisUtterance(text), ok = false; u.voice = v; u.lang = v.lang; u.rate = 1.02; u.pitch = 1.15;
    u.onstart = function () { ok = true; talking(true); }; u.onend = function () { talking(false); };
    u.onerror = function (e) { if (!ok && onFail && !(e && /interrupted|canceled/.test(e.error))) onFail(); else talking(false); };
    try { speechSynthesis.speak(u); } catch (e) { if (onFail) onFail(); }
  }
  // the computer's voices load a moment after the page: wait briefly for them the first time
  function voicesReady() {
    if (!window.speechSynthesis || !window.SpeechSynthesisUtterance) return Promise.resolve(false);
    if (speechSynthesis.getVoices().length) return Promise.resolve(true);
    return new Promise(function (res) { var t = setTimeout(function () { res(false); }, 700); speechSynthesis.addEventListener('voiceschanged', function () { clearTimeout(t); res(true); }, { once: true }); });
  }
  function speak(text) {
    stopVoice(); if (muted() || !text || NOVOICE[lang()]) return false;
    var n = VA.n, l = lang();
    voicesReady().then(function () { if (n !== VA.n) return; var v = voiceFor(l);
      if (v) browserSpeak(text, n, v, function () { azure(text, n, l); }); else azure(text, n, l); });
    return true;
  }
  function azure(text, n, l) {
    if (n !== VA.n) return; var list = parts(text), got = [];
    var get = function (i) { return got[i] || (got[i] = fetch('/.netlify/functions/tts', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ text: list[i], lang: l, female: true }) })
      .then(function (r) { if (!r.ok) throw new Error('no voice'); return r.blob(); })); };
    var play = function (i) {
      if (n !== VA.n) return; if (i >= list.length) { VA.audio = null; return talking(false); }
      get(i).then(function (bl) {
        if (n !== VA.n) return; if (i + 1 < list.length) get(i + 1).catch(function () {});   // the next part, while this one plays
        var a = new Audio(URL.createObjectURL(bl)); VA.audio = a; talking(true);
        a.onended = function () { if (n === VA.n) play(i + 1); }; a.onerror = function () { VA.audio = null; talking(false); };
        var pr = a.play(); if (pr && pr.catch) pr.catch(function () { VA.audio = null; talking(false); });   // the browser blocked the sound (no tap yet): she still types
      }, function () { VA.audio = null; talking(false); });
    };
    play(0);
  }
  // she types her words out in the console language (she sways and the halo glows while she talks)
  function say(text, ready) {   // ready: already in the console language (her hand-written greetings)
    if (!S.el) return; var gen = S.sayGen = (S.sayGen || 0) + 1; S.el.classList.add('talking');
    (ready ? Promise.resolve(text) : tr(text)).then(function (txt) {
      if (!S.el || gen !== S.sayGen) return; var t = S.el.querySelector('.bumi-t'), i = 0, g = ++S.typing;
      speak(txt);
      (function step() {
        if (!S.el || g !== S.typing) return;
        i = Math.min(txt.length, i + (txt.charCodeAt(i) > 0x2E80 ? 1 : 2));
        t.innerHTML = esc(txt.slice(0, i)) + '<span class="cur"></span>';
        if (i < txt.length) setTimeout(step, 22);
        else { t.innerHTML = esc(txt); S.typing = 0; if (!VA.audio && !(window.speechSynthesis && speechSynthesis.speaking)) talking(false); }
      })();
    });
  }

  var onEsg = function () { return /^#esg(\/|$)/.test(location.hash); };
  function show(ctx) {
    ctx = ctx || {};
    if (!onEsg()) { if (M.toast) M.toast('🌍 Bumi works in ESG & Sustainability: open it, then call her there.'); return; }
    css();
    if (S.el) { S.el.classList.remove('bumi-out'); say(hello(ctx), hello.ready); S.el.querySelector('.bumi-x').focus(); return; }   // already here: she greets again
    var who = S.who = pick(lang(), S.last);
    if (!who) { if (M.toast) M.toast('Bumi\'s ' + (LANG[lang()] === 'malay' ? 'Malay' : 'this language\'s') + ' render is not ready yet.'); return; }
    S.last = who.id;
    var entry = ENTRIES[Math.floor(Math.random() * ENTRIES.length)];
    var team = ready().filter(function (b) { return b.id !== who.id; }).slice(0, 4), more = BUMI.length - 1 - team.length;
    var fx = ''; for (var k = 0; k < 16; k++) { var a = k / 16 * Math.PI * 2, r = 62 + (k % 3) * 16; fx += '<i style="--x:' + Math.round(Math.cos(a) * r) + 'px;--y:' + Math.round(Math.sin(a) * r - 30) + 'px;background:' + ['#7CC152', '#FFD23F', '#6FA8FF', '#FFFFFF', '#FF9EC4'][k % 5] + (k % 2 ? ';border-radius:50%;width:9px;height:9px' : '') + '"></i>'; }
    var el = S.el = document.createElement('div'); el.className = 'bumi bumi-in bumi-in-' + entry; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'Bumi, your ESG audit lead');
    el.innerHTML = '<div class="bumi-say"><div class="bumi-hd"><b>Bumi</b><small>ESG audit lead</small><span class="bumi-wave" aria-hidden="true"><i></i><i></i><i></i><i></i></span><span class="sp"></span>' +
      '<button type="button" class="bumi-snd" title="' + (muted() ? 'Let Bumi speak aloud' : 'Mute Bumi') + '" aria-label="' + (muted() ? 'Turn Bumi\'s voice on' : 'Mute Bumi') + '">' + (muted() ? '🔇' : '🔊') + '</button>' +
      '<button type="button" class="bumi-x" title="Send Bumi away (Esc)" aria-label="Close Bumi">✕</button></div>' +
      '<p class="bumi-t" aria-live="polite"></p>' +
      '<div class="bumi-menu" role="group" aria-label="What Bumi can do"><button type="button" class="bumi-btn" data-do="role">What do you check?</button><button type="button" class="bumi-btn" data-do="start">Start the audit</button><button type="button" class="bumi-btn" data-do="setup">What do you need from me?</button></div>' +
      '<div class="bumi-team"><span>' + team.map(function (b) { return '<i title="' + esc(b.label) + ' Bumi"><img src="' + srcOf(b) + '" alt=""></i>'; }).join('') + (more > 0 ? '<i class="bumi-more" title="' + more + ' more Bumi">+' + more + '</i>' : '') + '</span>The Bumi team is working with me</div></div>' +
      '<div class="bumi-av" title="Tap to hear Bumi again"><div class="bumi-fx">' + fx + '</div><img class="bumi-f0" src="' + srcOf(who) + '" alt="Bumi, the ' + esc(who.label) + ' Bumi">' +
      (who.talk ? '<img class="bumi-fr bumi-ftalk" src="' + BASE + who.talk + '" alt="">' : '') + (who.blink ? '<img class="bumi-fr bumi-fblink" src="' + BASE + who.blink + '" alt="">' : '') + '</div>';
    document.body.appendChild(el); document.body.classList.add('bumi-on'); place(el); frames(el); whoosh(); drag(el); setTimeout(function () { if (S.el === el) friends(el); }, 650);
    el.querySelector('.bumi-menu').onclick = function (e) { var b = e.target.closest && e.target.closest('[data-do]'); if (b) menuDo(b.getAttribute('data-do'), ctx, el); };
    setTimeout(function () { if (S.el === el) { el.classList.remove('bumi-in'); el.classList.add('bumi-idle'); } }, 1150);
    el.querySelector('.bumi-x').onclick = hide;
    el.querySelector('.bumi-snd').onclick = function () { var m = !muted(); try { localStorage.setItem('champ-bumi-mute', m ? '1' : '0'); } catch (e) {} this.textContent = m ? '🔇' : '🔊'; this.title = m ? 'Let Bumi speak aloud' : 'Mute Bumi'; this.setAttribute('aria-label', m ? 'Turn Bumi\'s voice on' : 'Mute Bumi'); if (m) { stopVoice(); if (!S.typing) el.classList.remove('talking'); } };
    el.querySelector('.bumi-av').onclick = function () { if (el._moved) { el._moved = false; return; } say(hello(ctx), hello.ready); };   // tap her to hear her again (not after a drag)
    setTimeout(function () { if (S.el === el) say(hello(ctx), hello.ready); }, 700);
    setTimeout(function () { var x = el.querySelector('.bumi-x'); if (x) x.focus({ preventScroll: true }); }, 750);
  }
  // with frames: she opens her mouth in turn while talking, and blinks every few seconds
  function frames(el) {
    var tk = el.querySelector('.bumi-ftalk'), bl = el.querySelector('.bumi-fblink'); if (!tk && !bl) return;
    var t = setInterval(function () { if (!el.parentNode) return clearInterval(t); if (tk) tk.classList.toggle('on', el.classList.contains('talking') && Math.random() > 0.35); }, 140);
    var b = function () { if (!el.parentNode || !bl) return; bl.classList.add('on'); setTimeout(function () { bl.classList.remove('on'); }, 130); setTimeout(b, 2600 + Math.random() * 3400); }; setTimeout(b, 2400);
  }
  // drag her anywhere on the screen (by her picture); a tap without moving still makes her talk
  var POS = 'champ-bumi-pos';
  function moveTo(el, x, y) {   // keep at least her picture on the screen
    var w = el.offsetWidth, h = el.offsetHeight;
    el.style.left = Math.round(Math.max(-(w - 130), Math.min(innerWidth - 60, x))) + 'px';
    el.style.top = Math.round(Math.max(0, Math.min(innerHeight - 80, y))) + 'px';
    el.style.right = 'auto'; el.style.bottom = 'auto';
  }
  function place(el) { try { var p = JSON.parse(localStorage.getItem(POS) || 'null'); if (p && isFinite(p.x) && isFinite(p.y)) moveTo(el, p.x * innerWidth, p.y * innerHeight); } catch (e) {} }
  function drag(el) {
    [].forEach.call(el.querySelectorAll('img'), function (i) { i.draggable = false; });
    var on = false, h = null, sx = 0, sy = 0, ox = 0, oy = 0;
    el.addEventListener('dragstart', function (e) { e.preventDefault(); });
    el.addEventListener('pointerdown', function (e) {
      if (e.button !== 0) return;
      h = e.target.closest && (e.target.closest('.bumi-av') || (!e.target.closest('button') && e.target.closest('.bumi-hd'))); if (!h) return;
      var r = el.getBoundingClientRect(); on = true; el._moved = false; sx = e.clientX; sy = e.clientY; ox = r.left; oy = r.top;
      try { h.setPointerCapture(e.pointerId); } catch (x) {} e.preventDefault();
    });
    el.addEventListener('pointermove', function (e) {
      if (!on) return; var dx = e.clientX - sx, dy = e.clientY - sy;
      if (!el._moved && Math.abs(dx) + Math.abs(dy) < 5) return;
      el._moved = true; el.classList.add('dragging'); h.classList.add('dragging'); moveTo(el, ox + dx, oy + dy);
    });
    var end = function () { if (!on) return; on = false; el.classList.remove('dragging'); if (h) h.classList.remove('dragging');
      if (el._moved) { var r = el.getBoundingClientRect(); try { localStorage.setItem(POS, JSON.stringify({ x: r.left / innerWidth, y: r.top / innerHeight })); } catch (x) {} } };
    el.addEventListener('pointerup', end); el.addEventListener('pointercancel', end);
  }
  // she leaves when you leave ESG & Sustainability, and stays on screen when the window is resized
  window.addEventListener('hashchange', function () { if (S.el && !onEsg()) hide(); });
  window.addEventListener('resize', function () { if (S.el && S.el.style.left) { var r = S.el.getBoundingClientRect(); moveTo(S.el, r.left, r.top); } });
  // the role menu: what she checks, whether she can start, and what she needs from the team first
  function menuDo(what, ctx, el) {
    var say2 = function (msg) { say(msg); };
    if (what === 'role') return say2('I comb through every ESG and sustainability figure in the report with a fine comb. I check each one against the evidence in the Sustainability Vault, and I question you on any gap: a number you have entered that is not backed by evidence. I stick each gap as a note on the ESG report for the area lead (E to the Environmental Lead, S to the Social Lead, G to the Governance Lead; the rest shared between the project manager and the QA auditor), tagged #proof with a due date from the project plan.');
    if (what === 'setup') return say2('Before I can start, the Stakeholders need to be set up, especially the responsible consultants: each one needs an email and at least one area (E, S, G or carbon). Those are the people my sticky notes go to.');
    if (what === 'start') {
      if (!ctx || !ctx.id) return say2('Open an ESG report first, and I will audit that one.');
      if (el.classList.contains('working')) return;
      return team(ctx.id).then(function (r) {
        if (!r.people.length) return say2('I have no one to send sticky notes to yet. Add the responsible consultants under Stakeholders, each with an email and an area (E, S, G, Scope 3, Setup or Vault), then ask me again.');
        working(el, true); say2('My team and I are combing through every figure and checking it against the Sustainability Vault…');
        var d = new Date(), today = new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10), t0 = Date.now();
        return M.api('esgBumiAudit', { id: ctx.id, today: today }).then(function (res) {
          setTimeout(function () { working(el, false); done(el, res.audit, ctx); }, Math.max(0, 2600 - (Date.now() - t0)));   // long enough to see the team at work
        }, function (e) { working(el, false); say2((e && e.message) || 'The audit could not run just now. Please try again.'); });
      }, function () { say2('I could not reach the consultant list just now. Please try again.'); });
    }
    if (what === 'xls' || what === 'pdf') return M.api('esgBumiLast', { id: ctx.id }).then(function (r) { if (!r.audit) return say2('Run the audit first, then I can give you the checklist.'); (what === 'xls' ? excel : pdf)(r.audit); }, function (e) { say2((e && e.message) || 'I could not fetch the checklist.'); });
  }
  // what she says when the audit is done, and the checklist buttons
  function done(el, a, ctx) {
    var F = a.findings || [], red = F.filter(function (x) { return x.c === 'R'; }).length, who = {};
    F.forEach(function (x) { if (x.owner) who[x.owner] = (who[x.owner] || 0) + 1; });
    var names = Object.keys(who).map(function (n) { return n + ' (' + who[n] + ')'; });
    var msg = !F.length ? 'Done. Every figure I could check is backed by the Sustainability Vault, with its months and documents. Nothing to chase.'
      : 'Done. I found ' + F.length + ' gap' + (F.length === 1 ? '' : 's') + ' in the evidence' + (red ? ', ' + red + ' of them serious' : '') + '. ' +
        (a.added ? 'I stuck ' + a.added + ' new sticky note' + (a.added === 1 ? '' : 's') + ' on the report' : 'The sticky notes were already on the report') + (names.length ? ', for ' + names.join(', ') : '') + ', each tagged #proof with a due date' + (a.project ? ' from the project plan' : '') + '. They will see them in Today.' +
(a.closed ? ' ' + a.closed + ' earlier note' + (a.closed === 1 ? ' is' : 's are') + ' now fixed, so I ticked ' + (a.closed === 1 ? 'it' : 'them') + ' off.' : '');
    var PFn = F.filter(function (x) { return x.sec === 'policies'; }).length, P0 = a.policies;
    if (P0) msg += ' On policies: ' + P0.expectedMet + ' of the ' + P0.expected + ' this organisation should have, for its type and size, are in place' + (PFn ? '; I raised ' + PFn + ' policy point' + (PFn === 1 ? '' : 's') + '.' : '.') + ' Good-practice policies I leave to you.';
    if (F.length) msg += ' Each gap is also an issue in the RAID log' + (a.project ? ' and in the project plan\'s Issues' : '') + ', so you can track it to closed.';
    if (a.lead) msg += ' My guess for the lead consultant is ' + a.lead.name + '.';
    if (a.resN) msg += ' I set the resources on ' + a.resN + ' task' + (a.resN === 1 ? '' : 's') + ' of the project plan by my best guess (yours I left alone).';
    if (a.shared && a.shared.length) msg += ' What no area lead covers is shared between ' + a.shared.join(' and ') + '.';
    if (a.noEmail && a.noEmail.length) msg += ' ' + a.noEmail.join(', ') + ' ha' + (a.noEmail.length === 1 ? 's' : 've') + ' no email, so I cannot send them notes.';
    say(msg);
    var m = el.querySelector('.bumi-menu');
    if (m && !m.querySelector('[data-do="xls"]')) m.insertAdjacentHTML('beforeend', '<button type="button" class="bumi-btn" data-do="xls">⬇ Checklist (Excel)</button><button type="button" class="bumi-btn" data-do="pdf">🖨 Checklist (PDF)</button>');
    try { if (M.esgNotes && M.esgNotes.reload) M.esgNotes.reload(ctx.id).then(function () { if (M.esgNotes.fields) M.esgNotes.fields(); }); } catch (e) {}   // her notes show at once, on their sections and next to their figures
  }
  // 🏃 while she works: her friends (small) dash across the screen with clipboards, briefly
  function working(el, on) {
    el.classList.toggle('working', on);
    if (!on) return;
    var F = ready().filter(function (b) { return !S.who || b.id !== S.who.id; });
    F.forEach(function (b, i) {
      var m = document.createElement('div'); m.className = 'bumi-run'; m.setAttribute('aria-hidden', 'true');
      m.style.top = (18 + ((i * 23) % 60)) + 'vh'; m.style.animationDelay = (i * 0.35) + 's'; m.style.animationDirection = i % 2 ? 'reverse' : 'normal';
      m.innerHTML = '<img src="' + srcOf(b) + '" alt=""><i>📋</i>';
      document.body.appendChild(m); setTimeout(function () { if (m.parentNode) m.parentNode.removeChild(m); }, 2600 + i * 350);
    });
  }
  // 👭 on arrival: "these are my friends", a quick hello from the small Bumi, then they merge into her
  function friends(el) {
    var F = ready().filter(function (b) { return !S.who || b.id !== S.who.id; }); if (!F.length) return;
    var av = el.querySelector('.bumi-av'), box = document.createElement('div'); box.className = 'bumi-pals'; box.setAttribute('aria-hidden', 'true');
    box.innerHTML = F.map(function (b, i) { var a = (i + 0.5) / F.length * Math.PI - Math.PI; return '<i style="--x:' + Math.round(Math.cos(a) * 92) + 'px;--y:' + Math.round(Math.sin(a) * 70) + 'px;animation-delay:' + (i * 0.08) + 's"><img src="' + srcOf(b) + '" alt=""></i>'; }).join('');
    av.appendChild(box); setTimeout(function () { if (box.parentNode) box.parentNode.removeChild(box); }, 2300);
  }
  // ⬇ the checklist as Excel (the same library as the RAID log) and 🖨 as PDF (a print page the browser saves as PDF)
  var COL = { R: ['Serious', 'FFF8D7D5'], A: ['To fix', 'FFFDEFC8'], G: ['Check', 'FFDDF2E3'] };
  var dmy = function (s) { return s ? s.slice(8, 10) + '/' + s.slice(5, 7) + '/' + s.slice(0, 4) : ''; };
  var fname = function (a, ext) { return ('Bumi audit checklist - ' + (a.org || 'ESG report') + (a.year ? ' ' + a.year : '')).replace(/[\\/:*?"<>|]/g, '').slice(0, 80) + '.' + ext; };
  var xlsP = null;
  function loadXls() { if (window.ExcelJS) return Promise.resolve(window.ExcelJS); if (!xlsP) xlsP = new Promise(function (res, rej) { var sc = document.createElement('script'); sc.src = 'vendor/exceljs.min.js?v=440'; sc.onload = function () { res(window.ExcelJS); }; sc.onerror = function () { xlsP = null; rej(new Error('Could not load the Excel library.')); }; document.head.appendChild(sc); }); return xlsP; }
  function sorted(a) { var o = { R: 0, A: 1, G: 2 }; return (a.findings || []).slice().sort(function (x, y) { return (o[x.c] - o[y.c]) || String(x.due).localeCompare(String(y.due)); }); }
  function excel(a) {
    loadXls().then(function (X) {
      var wb = new X.Workbook(), ws = wb.addWorksheet('Checklist');
      ws.columns = [['Done', 7], ['Priority', 11], ['Figure', 28], ['Finding', 16], ['In the report', 15], ['In the vault', 15], ['Months', 9], ['What to do', 70], ['Area', 18], ['Responsible', 22], ['Due', 12]].map(function (c) { return { header: c[0], width: c[1] }; });
      ws.getRow(1).font = { bold: true, color: { argb: 'FFFFFFFF' } }; ws.getRow(1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1D4F85' } }; ws.views = [{ state: 'frozen', ySplit: 1 }];
      sorted(a).forEach(function (x) {
        var r = ws.addRow(['☐', COL[x.c][0], x.label, x.kind, x.report == null ? '' : x.report, x.vault == null ? '' : x.vault, x.months || '', x.msg, x.areaName || '', x.owner || 'Not assigned', x.due ? new Date(x.due + 'T00:00:00Z') : '']);
        r.getCell(2).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: COL[x.c][1] } }; r.getCell(11).numFmt = 'dd/mm/yyyy'; r.alignment = { vertical: 'top', wrapText: true };
      });
      var s = wb.addWorksheet('About'); s.columns = [{ width: 26 }, { width: 70 }];
      [['Organisation', a.org || ''], ['Year', a.year || ''], ['Audited', new Date(a.at).toLocaleString('en-AU')], ['Asked by', a.by || ''], ['Lead consultant (Bumi\'s guess)', a.lead ? a.lead.name + (a.lead.role ? ', ' + a.lead.role : '') : 'None yet'], ['Project', a.project || 'Not run as a project'], ['Findings', (a.findings || []).length]].forEach(function (r) { s.addRow(r).getCell(1).font = { bold: true }; });
      return wb.xlsx.writeBuffer();
    }).then(function (buf) { var x = document.createElement('a'); x.href = URL.createObjectURL(new Blob([buf], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' })); x.download = fname(a, 'xlsx'); document.body.appendChild(x); x.click(); setTimeout(function () { URL.revokeObjectURL(x.href); x.remove(); }, 1000); if (M.toast) M.toast('⬇ Bumi\'s checklist saved as Excel'); }, function (e) { say((e && e.message) || 'The Excel file could not be made.'); });
  }
  function pdf(a) {
    var w = window.open('', '_blank'); if (!w) { say('Please allow pop-ups for this site, and I will open the checklist to save as PDF.'); return; }
    var L = sorted(a), rows = L.map(function (x) { return '<tr class="' + x.c + '"><td>☐</td><td><b>' + COL[x.c][0] + '</b></td><td><b>' + esc(x.label) + '</b><br><small>' + esc(x.kind) + '</small></td><td>' + esc(x.msg) + '</td><td>' + esc(x.owner || 'Not assigned') + '<br><small>' + esc(x.areaName || '') + '</small></td><td>' + dmy(x.due) + '</td></tr>'; }).join('');
    w.document.write('<!DOCTYPE html><html><head><meta charset="utf-8"><title>' + esc(fname(a, 'pdf').replace(/\.pdf$/, '')) + '</title><style>@page{size:A4 landscape;margin:12mm}body{font:12px/1.45 system-ui,sans-serif;color:#1B2A3A}h1{font-size:20px;margin:0 0 2px}p.m{color:#5B6B7E;margin:0 0 12px}table{width:100%;border-collapse:collapse}th{text-align:left;background:#1D4F85;color:#fff;padding:6px}td{border-bottom:1px solid #D7E3F0;padding:6px;vertical-align:top}tr.R td:nth-child(2){background:#F8D7D5}tr.A td:nth-child(2){background:#FDEFC8}tr.G td:nth-child(2){background:#DDF2E3}small{color:#5B6B7E}</style></head><body>' +
      '<div class="bar"><button type="button" id="bPdf">⬇ Download PDF</button><button type="button" id="bXl">⬇ Download Excel</button><button type="button" id="bPr">🖨 Print</button><span id="bMsg"></span></div>' +
      '<h1>🌍 Bumi\'s audit checklist: ' + esc(a.org || 'ESG report') + (a.year ? ' ' + esc(a.year) : '') + '</h1><p class="m">Every figure checked against the Sustainability Vault · ' + esc(new Date(a.at).toLocaleDateString('en-AU')) + ' · ' + L.length + ' to fix' + (a.lead ? ' · Lead consultant: ' + esc(a.lead.name) : '') + ' · GKH Project Champ</p>' +
      (L.length ? '<table><thead><tr><th></th><th>Priority</th><th>Figure</th><th>What to do</th><th>Responsible</th><th>Due</th></tr></thead><tbody>' + rows + '</tbody></table>' : '<p>Nothing to fix: every figure is backed by evidence.</p>') +
      '</body></html>');
    w.document.close();
    var st = w.document.createElement('style'); st.textContent = '.bar{position:sticky;top:0;display:flex;gap:8px;align-items:center;padding:8px 0 10px;background:#fff;z-index:2}.bar button{font:600 13px system-ui,sans-serif;padding:8px 14px;border-radius:8px;border:1px solid #1D4F85;background:#fff;color:#1D4F85;cursor:pointer}.bar button:first-child{background:#1D4F85;color:#fff}#bMsg{color:#5B6B7E;font-size:12px}@media print{.bar{display:none}}'; w.document.head.appendChild(st);
    var msg = function (t) { var m = w.document.getElementById('bMsg'); if (m) m.textContent = t; };
    w.document.getElementById('bPr').onclick = function () { w.focus(); w.print(); };
    w.document.getElementById('bXl').onclick = function () { excel(a); };
    // ⬇ a real PDF file, straight to Downloads (no print preview): the same checklist as a branded table
    w.document.getElementById('bPdf').onclick = function () {
      if (!M.studio || !M.studio.pdf) return msg('Reload Champ to download the PDF; Print → Save as PDF works meanwhile.');
      msg('Making the PDF…'); var b = this; b.disabled = true;
      var D = { title: a.org || 'ESG report', kicker: 'Bumi\'s audit checklist', subtitle: (a.year ? a.year + ' · ' : '') + 'Every figure checked against the Sustainability Vault', short: 'Audit checklist', footer: 'Bumi\'s audit checklist · ' + (a.org || ''), fileBase: fname(a, 'pdf').replace(/\.pdf$/, ''), lang: 'en', noCover: true,
        chapters: [{ no: 1, title: 'Audit checklist', kicker: 'Bumi', blocks: [{ t: 'p', text: 'Checked ' + new Date(a.at).toLocaleDateString('en-AU') + '. ' + L.length + ' to fix.' + (a.lead ? ' Lead consultant: ' + a.lead.name + '.' : '') },
          L.length ? { t: 'table', head: ['Priority', 'Figure', 'What to do', 'Responsible', 'Due'], widths: [0.8, 1.4, 3.6, 1.4, 0.8], size: 7, rows: L.map(function (x) { return [{ t: COL[x.c][0], b: true }, { t: x.label + (x.kind ? ' (' + x.kind + ')' : ''), b: true }, x.msg, (x.owner || 'Not assigned') + (x.areaName ? ', ' + x.areaName : ''), dmy(x.due)]; }) } : { t: 'p', text: 'Nothing to fix: every figure is backed by evidence.' }] }] };
      M.studio.pdf(D).then(function (r) { var x = document.createElement('a'); x.href = URL.createObjectURL(r.blob); x.download = r.name; document.body.appendChild(x); x.click(); setTimeout(function () { URL.revokeObjectURL(x.href); x.remove(); }, 1500); b.disabled = false; msg('⬇ Saved to your Downloads: ' + r.name); },
        function (e) { b.disabled = false; msg('The PDF could not be made (' + e.message + '). Use Print → Save as PDF.'); });
    };
  }
  function hide() {
    var el = S.el; if (!el) return; S.el = null; S.typing = 0; stopVoice(); document.body.classList.remove('bumi-on');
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
