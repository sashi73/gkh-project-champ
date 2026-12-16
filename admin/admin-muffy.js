/* GKH Project Champ: 🐶 Muffy, the CRM's outreach agent, as a pet you can let out on the screen. He is Sashi's own cocker spaniel
   (assets/muffy/muffy-sit.webp, made from his photo). Drag him anywhere; he stays where you leave him (this browser remembers).
   Hover him for his tricks: bark, roll over, run, chase his tail, sleep. Double-click him to bark. He talks in a goofy cartoon
   voice (aloud unless muted; American, a boy). "Keep Muffy with me" lets him follow you to every page. The owner only. */
(function () {
  'use strict';
  var M = window.MBS = window.MBS || {};
  var IMG = '../assets/muffy/muffy-sit.webp';
  var LS = function (k, v) { try { if (v === undefined) return localStorage.getItem('muffy-' + k); localStorage.setItem('muffy-' + k, v); } catch (e) { return null; } };
  var CSS = '#muffyPet{position:fixed;z-index:70;width:112px;height:170px;touch-action:none;user-select:none;cursor:grab;filter:drop-shadow(0 6px 6px rgba(60,40,20,.28))}' +
    '#muffyPet.drag{cursor:grabbing}#muffyPet .mp-dog{position:absolute;left:0;bottom:0;width:112px;height:170px;transform-origin:50% 92%;animation:mpBreath 2.8s ease-in-out infinite}' +
    '#muffyPet .mp-dog img{width:100%;height:100%;object-fit:contain;object-position:bottom;pointer-events:none;-webkit-user-drag:none}' +
    '#muffyPet.face-l .mp-flip{transform:scaleX(-1)}#muffyPet .mp-flip{width:100%;height:100%;transition:transform .2s}' +
    '@keyframes mpBreath{0%,100%{transform:scale(1,1)}50%{transform:scale(1.015,1.03)}}' +
    '#muffyPet.bark .mp-dog{animation:mpBark .26s ease-out 3}@keyframes mpBark{0%,100%{transform:translateY(0) scale(1)}35%{transform:translateY(-16px) scale(1.04,.96) rotate(-4deg)}70%{transform:translateY(0) scale(1.06,.92)}}' +
    '#muffyPet.roll .mp-dog{animation:mpRoll 1.3s cubic-bezier(.45,.05,.4,1) 1}@keyframes mpRoll{0%{transform:translateX(0) rotate(0)}15%{transform:translateX(-6px) rotate(-12deg) scale(1,.9)}85%{transform:translateX(110px) rotate(360deg)}100%{transform:translateX(110px) rotate(360deg)}}' +
    '#muffyPet.run .mp-dog{animation:mpRun .32s ease-in-out infinite}@keyframes mpRun{0%,100%{transform:translateY(0) rotate(-3deg) scale(1.03,.96)}50%{transform:translateY(-14px) rotate(4deg) scale(.97,1.04)}}' +
    '#muffyPet.spin .mp-dog{animation:mpSpin 1.6s ease-in-out 1}@keyframes mpSpin{0%{transform:rotateY(0)}25%{transform:rotateY(180deg) translateX(-10px)}50%{transform:rotateY(360deg)}75%{transform:rotateY(540deg) translateX(10px)}100%{transform:rotateY(720deg)}}' +
    '#muffyPet.sleep .mp-dog{animation:none;transform:rotate(-78deg) translate(-40px,12px) scale(.92);transition:transform .8s;filter:saturate(.85) brightness(.95)}' +
    '#muffyPet.happy .mp-dog{animation:mpWig .18s ease-in-out 8}@keyframes mpWig{0%,100%{transform:rotate(-5deg)}50%{transform:rotate(5deg)}}' +
    '#muffyPet .mp-zz{position:absolute;right:-6px;top:30px;font:700 18px/1 Comic Sans MS,cursive;color:#64748b;opacity:0}#muffyPet.sleep .mp-zz{animation:mpZz 2.4s ease-in-out infinite}' +
    '@keyframes mpZz{0%{opacity:0;transform:translate(0,10px)}30%{opacity:1}100%{opacity:0;transform:translate(16px,-26px) scale(1.4)}}' +
    '#muffyPet .mp-say{position:absolute;bottom:160px;left:50%;transform:translateX(-30%);min-width:150px;max-width:260px;background:#fff;border:2px solid #f1d3a4;border-radius:16px;padding:8px 12px;font:600 13px/1.4 system-ui,sans-serif;color:#3b2a14;box-shadow:0 6px 16px rgba(0,0,0,.12);display:none;cursor:default}' +
    '#muffyPet .mp-say:after{content:"";position:absolute;left:28%;bottom:-9px;border:8px solid transparent;border-top-color:#f1d3a4;border-bottom:0}#muffyPet .mp-say.on{display:block}' +
    '#muffyPet .mp-tricks{position:absolute;left:50%;bottom:-36px;transform:translateX(-50%);display:none;gap:3px;background:#fff;border:1px solid #e5d3b3;border-radius:999px;padding:3px 5px;box-shadow:0 4px 12px rgba(0,0,0,.12);white-space:nowrap}' +
    '#muffyPet:hover .mp-tricks,#muffyPet:focus-within .mp-tricks{display:flex}#muffyPet .mp-tricks button{border:0;background:none;font-size:17px;cursor:pointer;padding:2px 4px;border-radius:8px}#muffyPet .mp-tricks button:hover,#muffyPet .mp-tricks button:focus-visible{background:#fff3df;outline:none}' +
    '@media (prefers-reduced-motion:reduce){#muffyPet .mp-dog{animation:none!important;transition:none!important}}';

  var V = { n: 0, busy: 0 };
  function css() { if (!document.getElementById('muffyCss')) { var s = document.createElement('style'); s.id = 'muffyCss'; s.textContent = CSS; document.head.appendChild(s); } }
  function muted() { return LS('mute') === '1'; }

  function bark(n) {   // a cartoon "woof": a falling tone with a puff of breath, n times
    try { var AC = window.AudioContext || window.webkitAudioContext; if (!AC || muted()) return; var ac = V.ac || (V.ac = new AC()); if (ac.state === 'suspended') ac.resume();
      for (var k = 0; k < (n || 2); k++) { var t = ac.currentTime + k * 0.26, o = ac.createOscillator(), o2 = ac.createOscillator(), g = ac.createGain(), f = ac.createBiquadFilter();
        o.type = 'sawtooth'; o2.type = 'square'; o.frequency.setValueAtTime(430, t); o.frequency.exponentialRampToValueAtTime(150, t + 0.16); o2.frequency.setValueAtTime(215, t); o2.frequency.exponentialRampToValueAtTime(90, t + 0.16);
        f.type = 'lowpass'; f.frequency.value = 1200; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.4, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.2);
        o.connect(f); o2.connect(f); f.connect(g); g.connect(ac.destination); o.start(t); o2.start(t); o.stop(t + 0.22); o2.stop(t + 0.22);
        var nb = ac.createBufferSource(), buf = ac.createBuffer(1, ac.sampleRate * 0.09, ac.sampleRate), ch = buf.getChannelData(0); for (var i = 0; i < ch.length; i++) ch[i] = (Math.random() * 2 - 1) * (1 - i / ch.length);
        var ng = ac.createGain(); ng.gain.value = 0.14; nb.buffer = buf; nb.connect(ng); ng.connect(ac.destination); nb.start(t); } } catch (e) { /* no sound */ }
  }
  var OPEN = ['Woof!', 'Ooh boy!', 'Gee whiz!', 'Arf arf!', 'Yippee!', 'Hot dog!'];
  function voice() {   // a man's American voice (never a British one): his goofy cartoon voice is pitched from it
    var vs = (window.speechSynthesis && speechSynthesis.getVoices()) || [];
    var us = vs.filter(function (v) { return /^en[-_]US/i.test(v.lang); });
    return us.filter(function (v) { return /male|guy|david|mark|alex|fred|ralph|aaron|eric|tom|daniel \(us\)|christopher|roger|steffan|andrew|brian/i.test(v.name) && !/female/i.test(v.name); })[0] || us[0] || vs.filter(function (v) { return /^en/i.test(v.lang) && !/GB|UK|AU|IE/i.test(v.lang); })[0] || null;
  }
  function speak(text, done) {   // phrase by phrase, the pitch bouncing low and high like a cartoon dog
    if (muted() || !window.speechSynthesis || !window.SpeechSynthesisUtterance) return done && setTimeout(done, 1200 + text.length * 30);
    try { speechSynthesis.cancel(); var parts = text.replace(/[🐶🐾✉️📬✨]/g, '').split(/(?<=[.!?,])\s+/).filter(Boolean), v = voice(), pitches = [0.72, 1.05, 0.62, 0.9], my = V.n;
      parts.forEach(function (p, i) { var u = new SpeechSynthesisUtterance(p); if (v) { u.voice = v; u.lang = v.lang; } else u.lang = 'en-US'; u.pitch = pitches[i % pitches.length]; u.rate = 1.12;
        if (i === parts.length - 1) u.onend = function () { if (my === V.n && done) done(); }; speechSynthesis.speak(u); });
    } catch (e) { if (done) done(); }
  }
  // say: into the floating Muffy's bubble when he is out, else into the CRM panel's bubble (#mfBub)
  function say(text, opts) {
    opts = opts || {}; var my = ++V.n; if (opts.goofy !== false && !/^(Woof|Arf|Ooh|Gee|Yippee|Hot dog|Whimper|WOOF)/.test(text)) text = OPEN[Math.floor(Math.random() * OPEN.length)] + ' ' + text;
    var pet = document.getElementById('muffyPet'), b = pet ? pet.querySelector('.mp-say') : document.getElementById('mfBub'); if (opts.bark) trick('bark');
    var panel = document.querySelector('.mf-photo'); if (panel) panel.classList.add('talk');
    var off = function () { if (my !== V.n) return; if (panel) panel.classList.remove('talk'); if (pet) setTimeout(function () { if (my === V.n) b.classList.remove('on'); }, 2500); };
    if (b) { b.classList.add('on'); var i = 0; (function type() { if (my !== V.n) return; i += 3; b.textContent = text.slice(0, i); if (i < text.length) setTimeout(type, 18); })(); }
    if (opts.speak === false) setTimeout(off, 1500 + text.length * 25); else speak(text, off);
  }

  // ---------- the floating Muffy ----------
  function pos(el, x, y) { var W = window.innerWidth, H = window.innerHeight; x = Math.max(4, Math.min(W - 116, x)); y = Math.max(60, Math.min(H - 174, y)); el.style.left = x + 'px'; el.style.top = y + 'px'; return [x, y]; }
  function out() {
    if (!(M.me && M.me.owner)) return; css(); var el = document.getElementById('muffyPet'); if (el) return el;
    el = document.createElement('div'); el.id = 'muffyPet'; el.setAttribute('role', 'img'); el.setAttribute('aria-label', 'Muffy, the outreach agent: drag him anywhere');
    el.innerHTML = '<div class="mp-say" aria-live="polite"></div><div class="mp-dog"><div class="mp-flip"><img src="' + IMG + '" alt=""></div></div><span class="mp-zz">z z</span>' +
      '<div class="mp-tricks"><button data-t="bark" title="Bark">🐾</button><button data-t="roll" title="Roll over">🌀</button><button data-t="run" title="Run around">🏃</button><button data-t="spin" title="Chase his tail">💫</button><button data-t="sleep" title="Nap">💤</button>' +
      '<button data-t="mute" title="Voice on or off">' + (muted() ? '🔇' : '🔊') + '</button><button data-t="home" title="Back in his basket">✕</button></div>';
    document.body.appendChild(el);
    var p = (LS('pos') || '').split(','); pos(el, +p[0] || window.innerWidth - 170, +p[1] || window.innerHeight - 240);
    var d = null;
    el.addEventListener('pointerdown', function (e) { if (e.target.closest('.mp-tricks,.mp-say')) return; d = { x: e.clientX - el.offsetLeft, y: e.clientY - el.offsetTop, moved: 0 }; el.setPointerCapture(e.pointerId); el.classList.add('drag'); el.classList.remove('sleep'); });
    el.addEventListener('pointermove', function (e) { if (!d) return; d.moved++; var nx = e.clientX - d.x; el.classList.toggle('face-l', nx < el.offsetLeft - 1 ? true : nx > el.offsetLeft + 1 ? false : el.classList.contains('face-l')); pos(el, nx, e.clientY - d.y); });
    el.addEventListener('pointerup', function () { if (!d) return; el.classList.remove('drag'); LS('pos', el.offsetLeft + ',' + el.offsetTop); if (d.moved > 3) { trick('happy'); if (Math.random() < 0.5) bark(1); } d = null; });
    el.addEventListener('dblclick', function () { trick('bark'); say(['I found people for you!', 'Wanna play fetch? I fetch emails!', 'Check my reasons before you send, okay?', 'Three customers a month. We can do it!'][Math.floor(Math.random() * 4)]); });
    el.querySelector('.mp-tricks').addEventListener('click', function (e) { var b = e.target.closest('[data-t]'); if (!b) return; var t = b.getAttribute('data-t');
      if (t === 'mute') { LS('mute', muted() ? '0' : '1'); b.textContent = muted() ? '🔇' : '🔊'; if (muted() && window.speechSynthesis) speechSynthesis.cancel(); return; }
      if (t === 'home') return home(); trick(t); });
    if (V.idle) clearInterval(V.idle); V.idle = setInterval(function () { var pet = document.getElementById('muffyPet'); if (!pet || V.busy || document.hidden) return; var r = Math.random(); if (r < 0.25) trick('spin'); else if (r < 0.5) trick('happy'); else if (r < 0.6) trick('run'); }, 40000);
    return el;
  }
  function home() { var el = document.getElementById('muffyPet'); if (el) el.remove(); LS('out', '0'); if (V.idle) clearInterval(V.idle); var b = document.getElementById('mfOut'); if (b) b.textContent = '🐾 Let Muffy out'; }
  function trick(t) {
    var el = document.getElementById('muffyPet'); if (t === 'bark') bark(2); if (!el) { var ph = document.querySelector('.mf-photo'); if (ph) { ph.classList.remove('hop'); void ph.offsetWidth; ph.classList.add('hop'); } return; }
    ['bark', 'roll', 'run', 'spin', 'sleep', 'happy'].forEach(function (k) { if (k !== t) el.classList.remove(k); });
    if (t === 'sleep') { el.classList.toggle('sleep'); if (el.classList.contains('sleep')) say('Zzz... wake me when someone replies.', { goofy: false, speak: false }); return; }
    V.busy = 1; void el.offsetWidth; el.classList.add(t);
    var end = function (ms, fn) { setTimeout(function () { el.classList.remove(t); V.busy = 0; if (fn) fn(); }, ms); };
    if (t === 'bark') { say('Woof woof!', { goofy: false, speak: false }); return end(800); }
    if (t === 'spin') return end(1600);
    if (t === 'happy') return end(1500);
    if (t === 'roll') return end(1300, function () { el.classList.toggle('face-l', false); pos(el, el.offsetLeft + 110, el.offsetTop); LS('pos', el.offsetLeft + ',' + el.offsetTop); say('Ta-daa! Did I do good?', { speak: false }); });
    if (t === 'run') {   // a dash to a new spot and back, facing the way he runs
      var W = window.innerWidth, x0 = el.offsetLeft, y0 = el.offsetTop, x1 = Math.max(10, Math.min(W - 130, x0 + (Math.random() < 0.5 ? -1 : 1) * (200 + Math.random() * 300))), y1 = Math.max(80, Math.min(window.innerHeight - 180, y0 + (Math.random() - 0.5) * 160));
      var steps = [[x1, y1], [x0, y0]], i = 0;
      (function leg() { if (i >= steps.length) { el.classList.remove('run'); V.busy = 0; LS('pos', el.offsetLeft + ',' + el.offsetTop); bark(1); return; }
        var s = steps[i++], sx = el.offsetLeft, sy = el.offsetTop, t0 = performance.now(), dur = Math.max(500, Math.hypot(s[0] - sx, s[1] - sy) * 2.2); el.classList.toggle('face-l', s[0] < sx);
        (function step(now) { var k = Math.min(1, (now - t0) / dur), e2 = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2; pos(el, sx + (s[0] - sx) * e2, sy + (s[1] - sy) * e2); if (k < 1) requestAnimationFrame(step); else setTimeout(leg, 250); })(performance.now()); })();
    }
  }
  M.muffy = { say: say, bark: bark, trick: trick, out: function () { LS('out', '1'); out(); say('Let me out to play? Yippee! Drag me anywhere.', { bark: true }); }, home: home, isOut: function () { return !!document.getElementById('muffyPet'); }, img: IMG, muted: muted, mute: function (on) { LS('mute', on ? '1' : '0'); } };
  // he stays out (on every page) once let out, until he goes back in his basket
  function boot() { if (LS('out') === '1' && M.me && M.me.owner) out(); }
  window.addEventListener('hashchange', function () { setTimeout(boot, 300); });
  var tries = 0; (function wait() { if (M.me) return boot(); if (++tries < 40) setTimeout(wait, 500); })();
  window.addEventListener('resize', function () { var el = document.getElementById('muffyPet'); if (el) pos(el, el.offsetLeft, el.offsetTop); });
})();
