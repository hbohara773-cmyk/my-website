/* chat.js — HB Ludo
   1) Neon glass reactions + quick messages (sent to friends, shown clearly on their screen)
   2) Living cat mascot: reacts automatically to the game (only YOU see/hear this, never sent)
      - rolls a 6, captures a piece, piece reaches home  -> happy + claps + meow
      - your piece gets captured                          -> sad + sad meow
      - idle: looks at the board, walks, yawns, sleeps
   Tap the cat to open the reactions popup.
   Only this file is needed. */
(function (global) {
  'use strict';

  /* ---------------- data ---------------- */
  // Order must match the server (it only checks the index numbers)
  var EMOJIS = ['😂', '😍', '😎', '😡', '😭', '👏', '🔥', '🎲', '😱', '🙏', '👍', '🥳'];
  var MSGS = [
    'Good game! 👏', 'Play fast ⏱', 'Thank you 🙏', 'Wait a bit',
    'Wow! Nice move 🔥', 'See you next time', 'Just luck 😅', 'Play again?'
  ];
  var NAMES = ['red', 'green', 'yellow', 'blue'];
  var COLORS = { red: '#ff3b5c', green: '#2dff7a', yellow: '#ffd400', blue: '#3aa0ff' };
  var COOLDOWN_MS = 2000;
  var CAT_W = 66, CAT_H = 66;

  var opt = { send: function () {}, myColor: function () { return 'red'; }, anchors: {} };
  var cat, pop, layer, lastSent = 0, autoClose = 0, lastRecv = {}, chatOn = false;

  /* ---------------- css ---------------- */
  var CSS = [
    '@property --hbc-a{syntax:"<angle>";initial-value:0deg;inherits:false}',

    /* ===== popup: transparent neon glass ===== */
    '.hbc-pop{position:fixed;left:10px;right:10px;bottom:calc(10px + env(safe-area-inset-bottom,0px));',
    'z-index:60;padding:12px;border-radius:24px;max-width:420px;margin:0 auto;',
    'font-family:Fredoka,system-ui,sans-serif;isolation:isolate;will-change:transform,opacity;',
    'background:linear-gradient(155deg,rgba(40,14,90,.30),rgba(4,30,58,.22));',
    '-webkit-backdrop-filter:blur(14px) saturate(1.5);backdrop-filter:blur(14px) saturate(1.5);',
    'box-shadow:0 10px 40px rgba(0,0,0,.35),0 0 26px rgba(180,75,255,.35),0 0 50px rgba(34,240,255,.18),inset 0 0 24px rgba(255,255,255,.05);',
    'opacity:0;transform:translateY(40px) scale(.9);pointer-events:none;visibility:hidden;',
    'transition:opacity .25s ease,transform .45s cubic-bezier(.2,.9,.3,1.25),visibility 0s linear .45s}',
    '.hbc-pop.hbc-open{opacity:1;transform:none;pointer-events:auto;visibility:visible;transition-delay:0s}',
    '.hbc-pop::before{content:"";position:absolute;inset:0;border-radius:inherit;padding:1.8px;z-index:-1;',
    'background:conic-gradient(from var(--hbc-a),#ff2d95,#b44bff,#22f0ff,#39ff88,#ffe53b,#ff2d95);',
    '-webkit-mask:linear-gradient(#000 0 0) content-box,linear-gradient(#000 0 0);',
    '-webkit-mask-composite:xor;mask:linear-gradient(#000 0 0) content-box exclude,linear-gradient(#000 0 0);',
    'mask-composite:exclude;animation:hbc-spin 5s linear infinite;filter:drop-shadow(0 0 6px #b44bff)}',
    '@keyframes hbc-spin{to{--hbc-a:360deg}}',

    '.hbc-head{display:flex;justify-content:space-between;align-items:center;margin:0 2px 10px}',
    '.hbc-title{font:700 15px/1 Fredoka,system-ui,sans-serif;letter-spacing:1.2px;text-transform:uppercase;',
    'background:linear-gradient(90deg,#22f0ff,#ff4fd8,#ffe53b);-webkit-background-clip:text;background-clip:text;',
    'color:transparent;-webkit-text-fill-color:transparent;filter:drop-shadow(0 0 6px #22f0ff88)}',
    '.hbc-close{width:30px;height:30px;border-radius:50%;border:1.5px solid #ff4fd8;background:rgba(255,79,216,.12);',
    'color:#fff;font:700 14px/1 system-ui,sans-serif;padding:0;display:flex;align-items:center;justify-content:center;',
    'box-shadow:0 0 10px #ff4fd899,inset 0 0 8px #ff4fd855;touch-action:manipulation;transition:transform .15s}',
    '.hbc-close:active{transform:scale(.85) rotate(90deg)}',

    '.hbc-emojis{display:grid;grid-template-columns:repeat(6,1fr);gap:7px}',
    '.hbc-emojis button{--c:hsl(var(--h) 100% 65%);height:42px;font-size:23px;border-radius:14px;padding:0;',
    'border:1px solid color-mix(in srgb,var(--c) 55%,transparent);',
    'background:radial-gradient(circle at 50% 30%,color-mix(in srgb,var(--c) 22%,transparent),rgba(255,255,255,.03));',
    'box-shadow:inset 0 0 10px color-mix(in srgb,var(--c) 18%,transparent);touch-action:manipulation;',
    'opacity:0;transform:translateY(14px) scale(.5);',
    'transition:opacity .28s ease,transform .4s cubic-bezier(.2,.9,.3,1.5),box-shadow .15s,background .15s}',
    '.hbc-open .hbc-emojis button{opacity:1;transform:none;transition-delay:calc(var(--i) * 24ms + 120ms)}',
    '.hbc-emojis button:active{transition-delay:0s;transform:scale(1.22);box-shadow:0 0 16px var(--c),inset 0 0 12px var(--c)}',

    '.hbc-msgs{display:flex;gap:7px;overflow-x:auto;margin-top:10px;padding:2px 1px 4px;scrollbar-width:none}',
    '.hbc-msgs::-webkit-scrollbar{display:none}',
    '.hbc-msgs button{flex:0 0 auto;padding:8px 14px;border-radius:999px;border:1px solid #ff4fd8aa;',
    'background:linear-gradient(135deg,rgba(255,79,216,.16),rgba(34,240,255,.10));color:#fff;',
    'font:500 13px Fredoka,system-ui,sans-serif;white-space:nowrap;text-shadow:0 0 6px #ff4fd8aa;',
    'opacity:0;transform:translateX(20px);touch-action:manipulation;',
    'transition:opacity .28s ease,transform .4s cubic-bezier(.2,.9,.3,1.3),box-shadow .15s,background .15s}',
    '.hbc-open .hbc-msgs button{opacity:1;transform:none;transition-delay:calc(var(--i) * 40ms + 300ms)}',
    '.hbc-msgs button:active{transition-delay:0s;background:rgba(255,79,216,.4);box-shadow:0 0 14px #ff4fd8;transform:scale(.95)}',

    /* ===== friends' reactions: big and clear ===== */
    '.hbc-layer{position:fixed;inset:0;pointer-events:none;z-index:45;overflow:hidden}',
    '.hbc-bubble{position:absolute;transform:translateX(-50%);display:flex;flex-direction:column;align-items:center;gap:1px;',
    'padding:7px 14px;border-radius:18px;background:rgba(8,10,28,.88);border:2px solid var(--c);color:#fff;white-space:nowrap;',
    'box-shadow:0 0 14px var(--c),0 0 28px color-mix(in srgb,var(--c) 45%,transparent),inset 0 0 10px color-mix(in srgb,var(--c) 35%,transparent);',
    'font:600 15px Fredoka,system-ui,sans-serif;animation:hbc-float 3.4s cubic-bezier(.2,.8,.3,1) forwards}',
    '.hbc-bubble.hbc-e{font-size:38px;padding:4px 16px 5px;line-height:1.1}',
    '.hbc-nm{font:600 10px/1.1 system-ui,sans-serif;letter-spacing:.4px;color:var(--c);text-shadow:0 0 6px var(--c)}',
    '@keyframes hbc-float{0%{opacity:0;transform:translate(-50%,14px) scale(.5)}',
    '9%{opacity:1;transform:translate(-50%,0) scale(1.18)}16%{transform:translate(-50%,0) scale(1)}',
    '85%{opacity:1}100%{opacity:0;transform:translate(-50%,-30px)}}',

    /* ===== cat mascot ===== */
    '.hbc-cat{position:fixed;left:-80px;top:0;width:' + CAT_W + 'px;height:' + CAT_H + 'px;z-index:50;padding:0;border:0;',
    'background:none;touch-action:manipulation;-webkit-tap-highlight-color:transparent;display:none;',
    'transition:top .25s ease;filter:drop-shadow(0 0 5px #22f0ffcc) drop-shadow(0 0 12px #b44bff88)}',
    '.hbc-cat.hbc-on{filter:drop-shadow(0 0 7px #ff4fd8) drop-shadow(0 0 16px #22f0ffaa)}',
    '.hbc-cat svg{width:100%;height:100%;overflow:visible;display:block}',
    '.hbc-cat.face-l svg{transform:scaleX(-1)}',
    '.hbc-badge{position:absolute;top:-6px;right:-8px;width:20px;height:20px;border-radius:50%;font-size:11px;line-height:18px;',
    'text-align:center;background:#0d0a2a;border:1.5px solid #ff4fd8;box-shadow:0 0 8px #ff4fd8;animation:hbc-pulse 2.2s ease-in-out infinite}',
    '@keyframes hbc-pulse{50%{transform:scale(1.15);box-shadow:0 0 14px #ff4fd8}}',

    '.hbc-cat .all{transform-box:fill-box;transform-origin:50% 100%;animation:hbc-breathe 3.2s ease-in-out infinite}',
    '@keyframes hbc-breathe{50%{transform:scaleY(1.025)}}',
    '.hbc-cat .tail{transform-origin:72px 84px;animation:hbc-tail 2.6s ease-in-out infinite}',
    '@keyframes hbc-tail{0%,100%{transform:rotate(-6deg)}50%{transform:rotate(10deg)}}',
    '.hbc-cat .head{transform-origin:50px 70px;transition:transform .35s cubic-bezier(.3,1.3,.5,1)}',
    '.hbc-cat .pupils{transform:translate(var(--lx,0px),var(--ly,0px));transition:transform .35s cubic-bezier(.3,1.3,.5,1)}',
    '.hbc-cat .lid{transform-box:fill-box;transform-origin:50% 0%;transform:scaleY(0);animation:hbc-blink 4.6s infinite}',
    '@keyframes hbc-blink{0%,91%,100%{transform:scaleY(0)}93.5%,96%{transform:scaleY(1)}}',
    '.hbc-cat .earL{transform-origin:36px 30px;transition:transform .3s}.hbc-cat .earR{transform-origin:64px 30px;transition:transform .3s}',
    '.hbc-cat .earL{animation:hbc-twL 7s infinite}@keyframes hbc-twL{0%,92%,100%{transform:rotate(0)}95%{transform:rotate(-9deg)}}',

    '.hbc-cat .e-happy,.hbc-cat .e-sleep,.hbc-cat .m-sad,.hbc-cat .m-open,.hbc-cat .brow,.hbc-cat .tear,.hbc-cat .z{display:none}',
    '.hbc-cat .blush{opacity:0;transition:opacity .3s}',

    /* happy */
    '.st-happy .e-open,.st-sleep .e-open,.st-yawn .e-open{display:none}',
    '.st-happy .e-happy{display:inline}.st-happy .m-smile{display:none}.st-happy .m-open{display:inline}.st-happy .blush{opacity:.75}',
    '.st-happy .all{animation:hbc-hop .46s cubic-bezier(.3,.7,.4,1) infinite}',
    '@keyframes hbc-hop{0%,100%{transform:translateY(0) scale(1.04,.94)}45%{transform:translateY(-10px) scale(.96,1.05)}}',
    '.st-happy .pawL{animation:hbc-clapL .23s ease-in-out infinite alternate}',
    '.st-happy .pawR{animation:hbc-clapR .23s ease-in-out infinite alternate}',
    '@keyframes hbc-clapL{from{transform:translate(2px,-14px)}to{transform:translate(9px,-18px)}}',
    '@keyframes hbc-clapR{from{transform:translate(-2px,-14px)}to{transform:translate(-9px,-18px)}}',
    '.st-happy .tail{animation-duration:.5s}',

    /* sad */
    '.st-sad .brow{display:inline}.st-sad .tear{display:inline;animation:hbc-tear 1.3s ease-in infinite}',
    '.st-sad .m-smile{display:none}.st-sad .m-sad{display:inline}',
    '.st-sad .head{transform:translateY(4px) rotate(-3deg)}',
    '.st-sad .earL{transform:rotate(-24deg)}.st-sad .earR{transform:rotate(24deg)}',
    '.st-sad .tail{animation:none;transform:rotate(-30deg)}',
    '.st-sad .all{animation:hbc-sag 2.4s ease-in-out infinite}',
    '@keyframes hbc-sag{50%{transform:translateY(2px) scaleY(.97)}}',
    '@keyframes hbc-tear{0%{opacity:0;transform:translateY(-4px)}25%{opacity:1}100%{opacity:0;transform:translateY(14px)}}',

    /* sleep */
    '.st-sleep .e-sleep,.st-yawn .e-sleep{display:inline}',
    '.st-sleep .head{transform:translateY(5px) rotate(5deg)}',
    '.st-sleep .tail{animation-duration:6s}',
    '.st-sleep .all{animation:hbc-snore 3.4s ease-in-out infinite}',
    '@keyframes hbc-snore{50%{transform:scaleY(1.05)}}',
    '.st-sleep .z{display:block;fill:#9fefff;font:700 15px Fredoka,system-ui,sans-serif;opacity:0;animation:hbc-z 2.6s ease-in-out infinite}',
    '.st-sleep .z2{animation-delay:.9s}.st-sleep .z3{animation-delay:1.8s}',
    '@keyframes hbc-z{0%{opacity:0;transform:translate(0,8px) scale(.6)}30%{opacity:1}100%{opacity:0;transform:translate(10px,-16px) scale(1.2)}}',

    /* yawn */
    '.st-yawn .m-smile{display:none}.st-yawn .m-open{display:inline}.st-yawn .head{transform:translateY(-3px) rotate(-6deg)}',

    /* watch the board */
    '.st-watch .head{transform:translateY(-2px) rotate(-5deg)}',

    /* walk */
    '.walking .all{animation:hbc-waddle .34s ease-in-out infinite alternate}',
    '@keyframes hbc-waddle{from{transform:rotate(-3deg) translateY(0)}to{transform:rotate(3deg) translateY(-3px)}}',
    '.walking .pawL{animation:hbc-stepL .34s ease-in-out infinite alternate}',
    '.walking .pawR{animation:hbc-stepR .34s ease-in-out infinite alternate}',
    '@keyframes hbc-stepL{from{transform:translate(-3px,0)}to{transform:translate(4px,-5px)}}',
    '@keyframes hbc-stepR{from{transform:translate(4px,-5px)}to{transform:translate(-3px,0)}}',

    /* particles from the cat (local only) */
    '.hbc-pt{position:fixed;font-size:19px;pointer-events:none;z-index:55;animation:hbc-rise 1.7s ease-out forwards}',
    '@keyframes hbc-rise{0%{opacity:0;transform:translate(0,0) scale(.4)}15%{opacity:1}100%{opacity:0;transform:translate(var(--dx),-76px) scale(1.25)}}',

    '@media (prefers-reduced-motion:reduce){.hbc-pop::before,.hbc-cat .all,.hbc-cat .tail{animation:none}}'
  ].join('');

  /* ---------------- helpers ---------------- */
  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }
  var now = function () { return Date.now(); };
  var rnd = function (a, b) { return a + Math.random() * (b - a); };

  /* ---------------- sounds (local, synthesized) ---------------- */
  var AC = null;
  function ac() {
    try {
      if (typeof audio === 'function') {
        var a = audio();
        if (a) { if (a.state === 'suspended' && a.resume) a.resume(); return a; }
      }
    } catch (e) {}
    try {
      if (!AC) { var C = global.AudioContext || global.webkitAudioContext; if (C) AC = new C(); }
      if (AC && AC.state === 'suspended') AC.resume();
    } catch (e) {}
    return AC;
  }
  function clap(n) {
    var a = ac(); if (!a || document.hidden) return;
    var t0 = a.currentTime + 0.02;
    for (var i = 0; i < n; i++) {
      var t = t0 + i * 0.17 + (i % 2 ? 0.015 : 0);
      var len = Math.floor(a.sampleRate * 0.07), buf = a.createBuffer(1, len, a.sampleRate), d = buf.getChannelData(0);
      for (var j = 0; j < len; j++) d[j] = (Math.random() * 2 - 1) * Math.pow(1 - j / len, 3);
      var s = a.createBufferSource(); s.buffer = buf;
      var f = a.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = rnd(1500, 2100); f.Q.value = 0.9;
      var g = a.createGain(); g.gain.value = 0.5;
      s.connect(f); f.connect(g); g.connect(a.destination); s.start(t);
    }
  }
  function meow(kind) {
    var a = ac(); if (!a || document.hidden) return;
    var t = a.currentTime + 0.01, o = a.createOscillator(), f = a.createBiquadFilter(), g = a.createGain();
    o.type = 'sawtooth'; f.type = 'bandpass'; f.Q.value = 3;
    if (kind === 'sad') {
      o.frequency.setValueAtTime(640, t); o.frequency.linearRampToValueAtTime(560, t + 0.2); o.frequency.linearRampToValueAtTime(340, t + 0.85);
      f.frequency.setValueAtTime(1500, t); f.frequency.linearRampToValueAtTime(650, t + 0.85);
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.11, t + 0.08); g.gain.linearRampToValueAtTime(0.09, t + 0.6); g.gain.linearRampToValueAtTime(0, t + 0.9);
    } else {
      o.frequency.setValueAtTime(480, t); o.frequency.linearRampToValueAtTime(900, t + 0.18); o.frequency.linearRampToValueAtTime(620, t + 0.46);
      f.frequency.setValueAtTime(1200, t); f.frequency.linearRampToValueAtTime(2300, t + 0.2); f.frequency.linearRampToValueAtTime(1400, t + 0.46);
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.11, t + 0.05); g.gain.linearRampToValueAtTime(0.09, t + 0.3); g.gain.linearRampToValueAtTime(0, t + 0.5);
    }
    o.connect(f); f.connect(g); g.connect(a.destination); o.start(t); o.stop(t + 1);
  }
  function pop2() { // small "ding" when a friend's reaction arrives
    var a = ac(); if (!a || document.hidden) return;
    var t = a.currentTime + 0.01, o = a.createOscillator(), g = a.createGain();
    o.type = 'sine'; o.frequency.setValueAtTime(760, t); o.frequency.exponentialRampToValueAtTime(1240, t + 0.09);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.1, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.18);
    o.connect(g); g.connect(a.destination); o.start(t); o.stop(t + 0.22);
  }

  /* ---------------- cat ---------------- */
  var CAT_SVG = [
    '<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">',
    '<ellipse cx="50" cy="96" rx="30" ry="4" fill="#22f0ff" opacity=".35"/>',
    '<g class="all">',
    '<path class="tail" d="M72 84 C94 84 98 58 84 52" fill="none" stroke="#ff9d3b" stroke-width="8" stroke-linecap="round"/>',
    '<ellipse cx="50" cy="78" rx="25" ry="19" fill="#ff9d3b"/>',
    '<ellipse cx="50" cy="82" rx="13" ry="12" fill="#ffe2b8"/>',
    '<g class="head">',
    '<g class="earL"><path d="M27 32 L25 8 L45 23 Z" fill="#ff9d3b"/><path d="M30 27 L29 15 L39 23 Z" fill="#ff7aa8"/></g>',
    '<g class="earR"><path d="M73 32 L75 8 L55 23 Z" fill="#ff9d3b"/><path d="M70 27 L71 15 L61 23 Z" fill="#ff7aa8"/></g>',
    '<circle cx="50" cy="45" r="26" fill="#ffa63f"/>',
    '<path d="M50 21 v8 M42 23 l1.5 6 M58 23 l-1.5 6" stroke="#d9781b" stroke-width="2.6" stroke-linecap="round" fill="none"/>',
    '<ellipse cx="50" cy="55" rx="13" ry="9" fill="#ffe8c8"/>',
    '<g class="e-open">',
    '<circle cx="39" cy="44" r="7.5" fill="#fff"/><circle cx="61" cy="44" r="7.5" fill="#fff"/>',
    '<g class="pupils"><ellipse cx="39" cy="44" rx="3.4" ry="5.2" fill="#1b1030"/><circle cx="40.2" cy="41.8" r="1.4" fill="#fff"/>',
    '<ellipse cx="61" cy="44" rx="3.4" ry="5.2" fill="#1b1030"/><circle cx="62.2" cy="41.8" r="1.4" fill="#fff"/></g>',
    '<ellipse class="lid" cx="39" cy="44" rx="8" ry="8" fill="#ffa63f"/><ellipse class="lid" cx="61" cy="44" rx="8" ry="8" fill="#ffa63f"/>',
    '</g>',
    '<g class="e-happy"><path d="M32 47 q7 -10 14 0 M54 47 q7 -10 14 0" stroke="#1b1030" stroke-width="3" stroke-linecap="round" fill="none"/></g>',
    '<g class="e-sleep"><path d="M32 45 q7 6 14 0 M54 45 q7 6 14 0" stroke="#1b1030" stroke-width="2.8" stroke-linecap="round" fill="none"/></g>',
    '<g class="brow"><path d="M32 39 L45 34 M68 39 L55 34" stroke="#7a3d0a" stroke-width="2.8" stroke-linecap="round" fill="none"/></g>',
    '<circle class="blush" cx="30" cy="54" r="4.5" fill="#ff5c8a"/><circle class="blush" cx="70" cy="54" r="4.5" fill="#ff5c8a"/>',
    '<path d="M47 52 h6 l-3 4 z" fill="#ff6f91"/>',
    '<path class="m-smile" d="M50 56 q-4 5 -9 2 M50 56 q4 5 9 2" stroke="#1b1030" stroke-width="2" stroke-linecap="round" fill="none"/>',
    '<path class="m-sad" d="M41 63 q9 -8 18 0" stroke="#1b1030" stroke-width="2.2" stroke-linecap="round" fill="none"/>',
    '<g class="m-open"><path d="M42 58 q8 13 16 0 z" fill="#7a1f3d"/><path d="M46 63 q4 4 8 0" fill="#ff7aa8"/></g>',
    '<path d="M28 54 h-15 M28 59 l-14 4 M72 54 h15 M72 59 l14 4" stroke="rgba(255,255,255,.85)" stroke-width="1.4" stroke-linecap="round"/>',
    '<path class="tear" d="M33 50 q-3.5 6 0 8.500 q3.500 -2.500 0 -8.500z" fill="#58c8ff"/>',
    '</g>',
    '<ellipse class="pawL" cx="40" cy="92" rx="8" ry="6" fill="#ffb15a"/><ellipse class="pawR" cx="60" cy="92" rx="8" ry="6" fill="#ffb15a"/>',
    '</g>',
    '<text class="z z1" x="66" y="26">z</text><text class="z z2" x="72" y="18">Z</text><text class="z z3" x="78" y="10">z</text>',
    '</svg>'
  ].join('');

  var state = 'idle', stateT = 0, walkT = 0, idleT = 0, lookT = 0, busyUntil = 0, sleepUntil = 0, lastAct = now();
  var faceL = false, wasOn = false, popOpen = false;

  function applyClass() {
    if (!cat) return;
    cat.className = 'hbc-cat st-' + state + (state === 'walk' ? ' walking' : '') + (faceL ? ' face-l' : '') + (popOpen ? ' hbc-on' : '');
  }
  function setState(name, ms) {
    clearTimeout(stateT);
    state = name; applyClass();
    if (ms) stateT = setTimeout(function () { if (state === name) { setState('idle'); setLook(0, 0); } }, ms);
  }
  function setLook(x, y) {
    if (!cat) return;
    cat.style.setProperty('--lx', x + 'px');
    cat.style.setProperty('--ly', y + 'px');
  }
  function bounds() {
    var d = document.getElementById('dice'), r = d && d.getBoundingClientRect();
    var max = r && r.width ? r.left - CAT_W - 6 : 90;
    return [8, Math.max(8, max)];
  }
  function freeze() {
    clearTimeout(walkT);
    var l = cat.getBoundingClientRect().left;
    cat.style.transition = 'top .25s ease';
    cat.style.left = l + 'px';
    faceL = false;
  }
  function walkTo(x) {
    var cur = cat.getBoundingClientRect().left, dist = Math.abs(x - cur);
    if (dist < 12) return;
    clearTimeout(walkT);
    var dur = dist / 62;
    faceL = x < cur;
    setState('walk');
    cat.style.transition = 'left ' + dur + 's linear, top .25s ease';
    cat.style.left = x + 'px';
    walkT = setTimeout(function () {
      cat.style.transition = 'top .25s ease';
      faceL = false;
      if (state === 'walk') setState('idle');
      applyClass();
    }, dur * 1000 + 40);
  }
  function burst(chars, n) {
    if (!cat || !layer) return;
    var r = cat.getBoundingClientRect();
    for (var i = 0; i < n; i++) {
      (function (i) {
        setTimeout(function () {
          var p = el('span', 'hbc-pt', chars[i % chars.length]);
          p.style.left = (r.left + r.width / 2 + rnd(-24, 24)) + 'px';
          p.style.top = (r.top + 6) + 'px';
          p.style.setProperty('--dx', rnd(-34, 34) + 'px');
          document.body.appendChild(p);
          setTimeout(function () { if (p.parentNode) p.parentNode.removeChild(p); }, 1800);
        }, i * 90);
      })(i);
    }
  }

  // reactions to the game (local only — never sent to friends)
  function react(kind) {
    if (!cat || !wasOn || document.hidden) return;
    lastAct = now();
    freeze();
    clearTimeout(lookT);
    if (kind === 'six') {
      setLook(0, -2); setState('happy', 1800); busyUntil = now() + 1800;
      meow('happy'); clap(2); burst(['🎲', '✨', '⭐'], 5);
    } else if (kind === 'cheer') {
      setLook(0, -2); setState('happy', 2600); busyUntil = now() + 2600;
      meow('happy'); clap(4); burst(['⭐', '👏', '💖', '🔥'], 7);
    } else if (kind === 'home') {
      setLook(0, -2); setState('happy', 2800); busyUntil = now() + 2800;
      meow('happy'); clap(5); burst(['🏠', '🎉', '💖', '⭐'], 8);
    } else if (kind === 'sad') {
      setLook(0, 2); setState('sad', 2800); busyUntil = now() + 2800;
      meow('sad'); burst(['💧', '💔'], 3);
    } else if (kind === 'win') {
      setLook(0, -2); setState('happy', 4600); busyUntil = now() + 4600;
      meow('happy'); clap(8); burst(['🏆', '🎉', '⭐', '💖', '🥳'], 14);
    } else if (kind === 'lose') {
      setLook(0, 2); setState('sad', 3600); busyUntil = now() + 3600;
      meow('sad'); burst(['💧'], 3);
    } else if (kind === 'clap') {
      setLook(0, -2); setState('happy', 1500); busyUntil = now() + 1500;
      clap(3); burst(['👏'], 3);
    } else if (kind === 'watch') {
      setLook(rnd(-2, 2), -3); setState('watch', 1500); busyUntil = now() + 1500;
    }
  }
  function later(ms, kind) { setTimeout(function () { react(kind); }, ms); }

  function me() {
    try { return (mode == 'cpu') ? hum[0] : mySeat; } catch (e) { return -1; }
  }
  var winKey = '';
  function onGame(m) {
    if (!m || !m.ev || !wasOn) return;
    var s0 = me();
    if (typeof s0 !== 'number' || s0 < 0) return;
    var delay = 0;
    m.ev.forEach(function (e) {
      if (e.e === 'roll') {
        delay += 650;
        if (e.s === s0 && e.v === 6) later(delay, 'six');
        else if (e.s !== s0 && e.v === 6 && Math.random() < 0.5) later(delay, 'watch');
      } else if (e.e === 'move') {
        delay += e.p0 < 0 ? 320 : e.r * 160 + 140;
        var q = e.p != null ? e.p : (e.p0 < 0 ? 0 : e.p0 + e.r);
        var caps = e.cap || [];
        var iCap = e.s === s0 && caps.some(function (c) { return c[0] !== s0; });
        var mineCap = caps.some(function (c) { return c[0] === s0; });
        var home = q === 56;
        if (iCap) { later(delay, 'cheer'); delay += 900; }
        else if (mineCap) { later(delay + 150, 'sad'); delay += 900; }
        else if (home && e.s === s0) { later(delay, 'home'); delay += 500; }
        else if (caps.length || home) { later(delay, Math.random() < 0.45 ? 'clap' : 'watch'); delay += 600; }
      }
    });
    var ended = false;
    try { ended = G && G.winner == null && m.g && m.g.winner != null; } catch (e) {}
    if (ended && winKey !== String(m.g.start)) {
      winKey = String(m.g.start);
      var pos = m.g.fin.indexOf(s0), last = m.g.fin.length - 1;
      later(delay + 600, pos === 0 ? 'win' : (pos < 0 || pos === last ? 'lose' : 'clap'));
    }
  }
  function hook() {
    try {
      var orig = global.push;
      if (typeof orig === 'function' && !orig.__hbcat) {
        var w = function (m) { try { onGame(m); } catch (e) {} return orig.apply(this, arguments); };
        w.__hbcat = 1;
        global.push = w;
      }
    } catch (e) {}
  }

  // idle life: look at the board, walk, yawn, sleep
  var LOOKS = [[0, -3], [-2.4, -3], [2.4, -3], [0, -3], [-3, -1], [3, -1], [0, 3]];
  function wake() { if (state === 'sleep') { setState('idle'); setLook(0, -2); lastAct = now(); } }
  function idleTick() {
    idleT = setTimeout(idleTick, rnd(2200, 6000));
    if (!wasOn || document.hidden || now() < busyUntil) return;
    if (state === 'sleep') { if (now() > sleepUntil) wake(); return; }
    if (state !== 'idle') return;
    var idleFor = now() - lastAct, r = Math.random();
    if (idleFor > 20000 && r < 0.5) {
      setLook(0, 0); setState('sleep'); sleepUntil = now() + rnd(9000, 15000);
    } else if (r < 0.5) {
      var l = LOOKS[Math.random() * LOOKS.length | 0]; setLook(l[0], l[1]);
      clearTimeout(lookT); lookT = setTimeout(function () { if (state === 'idle') setLook(0, -1); }, 1700);
    } else if (r < 0.74) {
      var b = bounds(); walkTo(rnd(b[0], b[1]));
    } else if (r < 0.87) {
      setLook(0, -2); setState('yawn', 1500);
    } else {
      setLook(rnd(-2, 2), -3); setState('watch', 1400);
    }
  }
  function enterCat() {
    cat.style.display = 'block';
    cat.style.transition = 'top .25s ease';
    cat.style.left = '-80px';
    void cat.offsetWidth;
    lastAct = now(); setLook(0, -2);
    var b = bounds();
    walkTo(b[0] + (b[1] - b[0]) * 0.35 + 6); // walks in from the left
  }
  function frame() {
    if (!cat) return;
    var g = document.getElementById('game'), on = !!(g && g.classList.contains('on'));
    if (on !== wasOn) {
      wasOn = on;
      if (on) enterCat();
      else { cat.style.display = 'none'; hide(); setState('idle'); }
    }
    if (!on) return;
    var d = document.getElementById('dice'), r = d && d.getBoundingClientRect();
    if (r && r.height > 0) {
      cat.style.top = Math.max(0, Math.min(innerHeight - CAT_H - 4, r.top + r.height / 2 - CAT_H / 2 + 16)) + 'px';
      if (state !== 'walk') {
        var b = bounds(), l = parseFloat(cat.style.left);
        if (isNaN(l) || l < b[0] || l > b[1]) cat.style.left = Math.max(b[0], Math.min(b[1], isNaN(l) ? b[0] : l)) + 'px';
      }
    }
  }

  /* ---------------- popup ---------------- */
  function build() {
    var st = el('style'); st.textContent = CSS; document.head.appendChild(st);

    layer = el('div', 'hbc-layer');

    cat = el('button', 'hbc-cat');
    cat.setAttribute('aria-label', 'Reactions');
    cat.innerHTML = CAT_SVG;
    cat.appendChild(el('span', 'hbc-badge', '💬'));
    cat.addEventListener('click', onCatTap);

    pop = el('div', 'hbc-pop');
    var head = el('div', 'hbc-head');
    head.appendChild(el('span', 'hbc-title', 'Reactions'));
    var close = el('button', 'hbc-close', '✕');
    close.setAttribute('aria-label', 'Close');
    close.addEventListener('click', hide);
    head.appendChild(close);

    var grid = el('div', 'hbc-emojis');
    EMOJIS.forEach(function (e, i) {
      var b = el('button', '', e);
      b.style.setProperty('--i', i);
      b.style.setProperty('--h', (i * 30) % 360);
      b.addEventListener('click', function () { send('e', i); });
      grid.appendChild(b);
    });
    var msgs = el('div', 'hbc-msgs');
    MSGS.forEach(function (m, i) {
      var b = el('button', '', m);
      b.style.setProperty('--i', i);
      b.addEventListener('click', function () { send('m', i); });
      msgs.appendChild(b);
    });

    pop.appendChild(head); pop.appendChild(grid); pop.appendChild(msgs);
    document.body.appendChild(layer);
    document.body.appendChild(pop);
    document.body.appendChild(cat);

    setInterval(frame, 300);
    idleT = setTimeout(idleTick, 3000);
    addEventListener('resize', frame);
    document.addEventListener('visibilitychange', function () { if (!document.hidden) frame(); });
  }

  function onCatTap() {
    lastAct = now();
    if (state === 'sleep') wake();
    if (!chatOn) { // vs bots: no chat, the cat just purrs happily
      freeze(); setLook(0, -2); setState('happy', 1200); busyUntil = now() + 1200; meow('happy'); burst(['💖'], 2);
      return;
    }
    toggle();
    if (popOpen) { setLook(0, -2); meow('happy'); }
  }
  function show() {
    pop.classList.add('hbc-open'); popOpen = true; applyClass();
    clearTimeout(autoClose);
    autoClose = setTimeout(hide, 7000); // auto-close so it never blocks the game
  }
  function hide() {
    if (!pop) return;
    pop.classList.remove('hbc-open'); popOpen = false; applyClass();
    clearTimeout(autoClose);
  }
  function toggle() { pop.classList.contains('hbc-open') ? hide() : show(); }

  function send(kind, idx) {
    var t = now();
    if (t - lastSent < COOLDOWN_MS) return; // anti-spam
    lastSent = t;
    var payload = { c: opt.myColor(), k: kind, i: idx };
    opt.send(payload);
    receive(payload, true); // show on my own screen immediately
    hide();
  }

  function receive(p, mine) {
    if (!p || !COLORS[p.c]) return;
    if (p.k !== 'e' && p.k !== 'm') return;
    var list = p.k === 'e' ? EMOJIS : MSGS, text = list[p.i];
    if (typeof text !== 'string') return;
    var t = now();
    if (!mine && lastRecv[p.c] && t - lastRecv[p.c] < 1200) return;
    lastRecv[p.c] = t;
    bubble(p.c, text, p.k === 'e', mine);
    if (!mine) { pop2(); if (wasOn && state === 'idle') { setLook(0, -3); busyUntil = now() + 900; } }
  }

  function bubble(color, text, isEmoji, mine) {
    while (layer.children.length >= 4) layer.removeChild(layer.firstChild);
    var nm = 'You';
    if (!mine) {
      try { nm = G.names[NAMES.indexOf(color)] || color; } catch (e) { nm = color; }
    }
    var b = el('div', 'hbc-bubble' + (isEmoji ? ' hbc-e' : ''));
    b.appendChild(el('span', '', text));
    b.appendChild(el('small', 'hbc-nm', nm));
    b.style.setProperty('--c', COLORS[color]);
    var x, y, a = opt.anchors && opt.anchors[color] && document.querySelector(opt.anchors[color]);
    if (a) {
      var r = a.getBoundingClientRect();
      x = r.left + r.width / 2;
      // above top cards, below bottom cards — never cover the board
      y = (r.top + r.height / 2 < innerHeight / 2) ? Math.max(4, r.top - 62) : r.bottom + 4;
    } else {
      x = innerWidth / 2; y = innerHeight * 0.80 - layer.children.length * 56;
    }
    b.style.left = Math.max(80, Math.min(innerWidth - 80, x)) + 'px';
    b.style.top = y + 'px';
    layer.appendChild(b);
    setTimeout(function () { if (b.parentNode) b.parentNode.removeChild(b); }, 3500);
  }

  global.HBChat = {
    init: function (o) {
      for (var k in o) opt[k] = o[k];
      if (!cat) build();
      hook();
    },
    receive: function (p) { receive(p, false); },
    setVisible: function (v) { // true = chat with friends is available (online). Cat shows in every game.
      chatOn = !!v;
      if (!v) hide();
    }
  };
  hook();
})(window);
