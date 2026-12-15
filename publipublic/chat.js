/* chat.js — HB Ludo: neon glass emoji reactions + quick messages
   Works in every mode (Online, Friends). No backdrop, opens at the bottom
   without covering the board, bubbles ignore touches, auto-closes after a pick. */
(function (global) {
  'use strict';

  // Order must match the server (it only checks the index numbers)
  var EMOJIS = ['😂', '😍', '😎', '😡', '😭', '👏', '🔥', '🎲', '😱', '🙏', '👍', '🥳'];
  var MSGS = [
    'Good game! 👏', 'Play fast ⏱', 'Thank you 🙏', 'Wait a bit',
    'Wow! Nice move 🔥', 'See you next time', 'Just luck 😅', 'Play again?'
  ];
  var COLORS = { red: '#ff3b5c', green: '#2dff7a', yellow: '#ffd400', blue: '#3aa0ff' };
  var COOLDOWN_MS = 2000;

  var opt = { send: function () {}, myColor: function () { return 'red'; }, anchors: {} };
  var btn, pop, layer, lastSent = 0, autoClose = 0, lastRecv = {};

  var CSS = [
    '@property --hbc-a{syntax:"<angle>";initial-value:0deg;inherits:false}',

    /* floating open button */
    '.hbc-btn{position:fixed;left:14px;bottom:20%;width:46px;height:46px;border-radius:50%;',
    'border:1.5px solid #22f0ff;background:rgba(8,12,28,.55);font-size:23px;line-height:1;z-index:50;',
    'box-shadow:0 0 10px #22f0ff99,inset 0 0 10px #22f0ff44;-webkit-backdrop-filter:blur(8px);backdrop-filter:blur(8px);',
    'display:flex;align-items:center;justify-content:center;padding:0;color:#fff;touch-action:manipulation;',
    'transition:transform .2s cubic-bezier(.2,.9,.3,1.4),box-shadow .2s}',
    '.hbc-btn:active{transform:scale(.88)}',
    '.hbc-btn.hbc-on{transform:rotate(-12deg) scale(1.1);box-shadow:0 0 16px #ff4fd8,0 0 26px #22f0ff88,inset 0 0 10px #ff4fd855;border-color:#ff4fd8}',

    /* popup: transparent glass */
    '.hbc-pop{position:fixed;left:10px;right:10px;bottom:calc(10px + env(safe-area-inset-bottom,0px));',
    'z-index:60;padding:12px 12px 12px;border-radius:24px;max-width:420px;margin:0 auto;',
    'font-family:Fredoka,system-ui,sans-serif;isolation:isolate;',
    'background:linear-gradient(155deg,rgba(40,14,90,.30),rgba(4,30,58,.22));',
    '-webkit-backdrop-filter:blur(14px) saturate(1.5);backdrop-filter:blur(14px) saturate(1.5);',
    'box-shadow:0 10px 40px rgba(0,0,0,.35),0 0 26px rgba(180,75,255,.35),0 0 50px rgba(34,240,255,.18),inset 0 0 24px rgba(255,255,255,.05);',
    'opacity:0;transform:translateY(34px) scale(.92);pointer-events:none;',
    'transition:opacity .22s ease,transform .38s cubic-bezier(.2,.9,.3,1.25)}',
    '.hbc-pop.hbc-open{opacity:1;transform:none;pointer-events:auto}',

    /* spinning neon border */
    '.hbc-pop::before{content:"";position:absolute;inset:0;border-radius:inherit;padding:1.8px;z-index:-1;',
    'background:conic-gradient(from var(--hbc-a),#ff2d95,#b44bff,#22f0ff,#39ff88,#ffe53b,#ff2d95);',
    '-webkit-mask:linear-gradient(#000 0 0) content-box,linear-gradient(#000 0 0);',
    '-webkit-mask-composite:xor;mask:linear-gradient(#000 0 0) content-box exclude,linear-gradient(#000 0 0);',
    'mask-composite:exclude;animation:hbc-spin 5s linear infinite;filter:drop-shadow(0 0 6px #b44bff)}',
    '@keyframes hbc-spin{to{--hbc-a:360deg}}',

    /* header */
    '.hbc-head{display:flex;justify-content:space-between;align-items:center;margin:0 2px 10px}',
    '.hbc-title{font:700 15px/1 Fredoka,system-ui,sans-serif;letter-spacing:1.2px;text-transform:uppercase;',
    'background:linear-gradient(90deg,#22f0ff,#ff4fd8,#ffe53b);-webkit-background-clip:text;background-clip:text;',
    'color:transparent;-webkit-text-fill-color:transparent;filter:drop-shadow(0 0 6px #22f0ff88)}',
    '.hbc-close{width:30px;height:30px;border-radius:50%;border:1.5px solid #ff4fd8;background:rgba(255,79,216,.12);',
    'color:#fff;font:700 14px/1 system-ui,sans-serif;padding:0;display:flex;align-items:center;justify-content:center;',
    'box-shadow:0 0 10px #ff4fd899,inset 0 0 8px #ff4fd855;touch-action:manipulation;transition:transform .15s}',
    '.hbc-close:active{transform:scale(.85) rotate(90deg)}',

    /* emoji grid */
    '.hbc-emojis{display:grid;grid-template-columns:repeat(6,1fr);gap:7px}',
    '.hbc-emojis button{--c:hsl(var(--h) 100% 65%);height:42px;font-size:23px;border-radius:14px;padding:0;',
    'border:1px solid color-mix(in srgb,var(--c) 55%,transparent);',
    'background:radial-gradient(circle at 50% 30%,color-mix(in srgb,var(--c) 22%,transparent),rgba(255,255,255,.03));',
    'box-shadow:inset 0 0 10px color-mix(in srgb,var(--c) 18%,transparent);touch-action:manipulation;',
    'opacity:0;transform:translateY(12px) scale(.5);',
    'transition:opacity .25s ease,transform .35s cubic-bezier(.2,.9,.3,1.5),box-shadow .15s,background .15s}',
    '.hbc-open .hbc-emojis button{opacity:1;transform:none;transition-delay:calc(var(--i) * 22ms + 90ms)}',
    '.hbc-emojis button:active{transition-delay:0s;transform:scale(1.22);box-shadow:0 0 16px var(--c),inset 0 0 12px var(--c)}',

    /* quick message chips */
    '.hbc-msgs{display:flex;gap:7px;overflow-x:auto;margin-top:10px;padding:2px 1px 4px;scrollbar-width:none}',
    '.hbc-msgs::-webkit-scrollbar{display:none}',
    '.hbc-msgs button{flex:0 0 auto;padding:8px 14px;border-radius:999px;border:1px solid #ff4fd8aa;',
    'background:linear-gradient(135deg,rgba(255,79,216,.16),rgba(34,240,255,.10));color:#fff;',
    'font:500 13px Fredoka,system-ui,sans-serif;white-space:nowrap;text-shadow:0 0 6px #ff4fd8aa;',
    'opacity:0;transform:translateX(18px);touch-action:manipulation;',
    'transition:opacity .25s ease,transform .35s cubic-bezier(.2,.9,.3,1.3),box-shadow .15s,background .15s}',
    '.hbc-open .hbc-msgs button{opacity:1;transform:none;transition-delay:calc(var(--i) * 35ms + 260ms)}',
    '.hbc-msgs button:active{transition-delay:0s;background:rgba(255,79,216,.4);box-shadow:0 0 14px #ff4fd8;transform:scale(.95)}',

    /* floating bubbles */
    '.hbc-layer{position:fixed;inset:0;pointer-events:none;z-index:45;overflow:hidden}',
    '.hbc-bubble{position:absolute;transform:translateX(-50%);padding:6px 12px;border-radius:16px;',
    'background:rgba(8,10,28,.82);border:1.5px solid var(--c);color:#fff;white-space:nowrap;',
    'box-shadow:0 0 12px var(--c),inset 0 0 8px color-mix(in srgb,var(--c) 35%,transparent);',
    'font:600 13px system-ui,sans-serif;animation:hbc-float 2.6s ease-out forwards}',
    '.hbc-bubble.hbc-e{font-size:28px;padding:4px 12px}',
    '@keyframes hbc-float{0%{opacity:0;transform:translate(-50%,10px) scale(.6)}',
    '12%{opacity:1;transform:translate(-50%,0) scale(1.08)}20%{transform:translate(-50%,0) scale(1)}',
    '80%{opacity:1}100%{opacity:0;transform:translate(-50%,-28px)}}',
    '@media (prefers-reduced-motion:reduce){.hbc-pop::before{animation:none}',
    '.hbc-bubble{animation-duration:2.6s;animation-name:hbc-fade}',
    '@keyframes hbc-fade{0%,80%{opacity:1}100%{opacity:0}}}'
  ].join('');

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }

  function build() {
    var st = el('style'); st.textContent = CSS; document.head.appendChild(st);

    layer = el('div', 'hbc-layer');
    btn = el('button', 'hbc-btn', '😊');
    btn.setAttribute('aria-label', 'Emoji and quick messages');
    btn.addEventListener('click', toggle);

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
    document.body.appendChild(btn);
    document.body.appendChild(pop);
  }

  function show() {
    pop.classList.add('hbc-open');
    btn.classList.add('hbc-on');
    clearTimeout(autoClose);
    autoClose = setTimeout(hide, 7000); // auto-close so it never blocks the game
  }
  function hide() {
    pop.classList.remove('hbc-open');
    btn.classList.remove('hbc-on');
    clearTimeout(autoClose);
  }
  function toggle() { pop.classList.contains('hbc-open') ? hide() : show(); }

  function send(kind, idx) {
    var now = Date.now();
    if (now - lastSent < COOLDOWN_MS) return; // anti-spam
    lastSent = now;
    var payload = { c: opt.myColor(), k: kind, i: idx };
    opt.send(payload);
    receive(payload, true); // show on my own screen immediately
    hide();
  }

  function receive(p, mine) {
    if (!p || !COLORS[p.c]) return;
    var list = p.k === 'e' ? EMOJIS : MSGS;
    if (p.k !== 'e' && p.k !== 'm') return;
    var text = list[p.i];
    if (typeof text !== 'string') return;
    var t = Date.now();
    if (!mine && lastRecv[p.c] && t - lastRecv[p.c] < 1200) return;
    lastRecv[p.c] = t;
    bubble(p.c, text, p.k === 'e');
  }

  function bubble(color, text, isEmoji) {
    while (layer.children.length >= 3) layer.removeChild(layer.firstChild);
    var b = el('div', 'hbc-bubble' + (isEmoji ? ' hbc-e' : ''), text);
    b.style.setProperty('--c', COLORS[color]);
    var x, y, a = opt.anchors && opt.anchors[color] && document.querySelector(opt.anchors[color]);
    if (a) {
      var r = a.getBoundingClientRect();
      x = r.left + r.width / 2;
      // above top cards, below bottom cards — never cover the board
      y = (r.top + r.height / 2 < innerHeight / 2) ? Math.max(4, r.top - 44) : r.bottom + 4;
    } else { // no anchor: near the button
      x = 120; y = innerHeight * 0.80 - layer.children.length * 44;
    }
    b.style.left = Math.max(70, Math.min(innerWidth - 70, x)) + 'px';
    b.style.top = y + 'px';
    layer.appendChild(b);
    setTimeout(function () { if (b.parentNode) b.parentNode.removeChild(b); }, 2700);
  }

  global.HBChat = {
    init: function (o) {
      for (var k in o) opt[k] = o[k];
      if (!btn) build();
    },
    receive: function (p) { receive(p, false); },
    setVisible: function (v) { // hide when playing against bots
      if (btn) btn.style.display = v ? '' : 'none';
      if (!v) hide();
    }
  };
})(window);
