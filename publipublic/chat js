/* chat.js — HB Ludo: neon emoji reactions + quick messages
   सबै mode (Online, साथी सँग, Tournament) मा एउटै फाइल चल्छ।
   खेलको बीचमा बाधा नपुर्‍याउन: backdrop छैन, बोर्ड/dice नढाक्ने तल्लो भागमा खुल्छ,
   bubble मा pointer-events छैन, छनोट गरेपछि आफैं बन्द हुन्छ। */
(function (global) {
  'use strict';

  // दुवै तर्फ (client र server) को क्रम उस्तै हुनुपर्छ — server ले संख्या मात्र जाँच्छ
  var EMOJIS = ['😂', '😍', '😎', '😡', '😭', '👏', '🔥', '🎲', '😱', '🙏', '👍', '🥳'];
  var MSGS = [
    'राम्रो खेल! 👏', 'छिटो खेल्नुस् ⏱', 'धन्यवाद 🙏', 'अलिकति पर्खनुस्',
    'वाह! के चाल हो 🔥', 'अर्को चोटि भेटौंला', 'भाग्य नै हो 😅', 'फेरि खेलौं?'
  ];
  var COLORS = { red: '#ff3b5c', green: '#2dff7a', yellow: '#ffd400', blue: '#3aa0ff' };
  var COOLDOWN_MS = 2000;

  var opt = { send: function () {}, myColor: function () { return 'red'; }, anchors: {} };
  var btn, pop, layer, lastSent = 0, autoClose = 0, muted = false, lastRecv = {};

  try { muted = localStorage.getItem('hbchat_muted') === '1'; } catch (e) {}

  var CSS = [
    '.hbc-btn{position:fixed;left:14px;bottom:20%;width:46px;height:46px;border-radius:50%;',
    'border:1.5px solid #22f0ff;background:rgba(8,12,28,.78);font-size:23px;line-height:1;z-index:50;',
    'box-shadow:0 0 10px #22f0ff99,inset 0 0 10px #22f0ff44;backdrop-filter:blur(6px);',
    'display:flex;align-items:center;justify-content:center;padding:0;color:#fff;touch-action:manipulation}',
    '.hbc-btn:active{transform:scale(.92)}',
    '.hbc-btn.hbc-off{border-color:#667;box-shadow:none;opacity:.7}',

    '.hbc-pop{position:fixed;left:10px;right:10px;bottom:calc(10px + env(safe-area-inset-bottom,0px));',
    'z-index:60;padding:10px;border-radius:18px;max-width:420px;margin:0 auto;font-family:Fredoka,system-ui,sans-serif;',
    'background:linear-gradient(160deg,rgba(18,8,48,.94),rgba(4,22,42,.94));',
    'box-shadow:0 0 0 1.5px #b44bff,0 0 16px #b44bffaa,0 0 34px #22f0ff55;',
    'opacity:0;transform:translateY(22px) scale(.96);pointer-events:none;',
    'transition:opacity .18s ease,transform .22s cubic-bezier(.2,.9,.3,1.2)}',
    '.hbc-pop.hbc-open{opacity:1;transform:none;pointer-events:auto}',

    '.hbc-head{display:flex;justify-content:space-between;align-items:center;margin:0 2px 6px;',
    'font:600 12px/1 system-ui,sans-serif;color:#9fefff;letter-spacing:.3px}',
    '.hbc-head button{background:none;border:0;color:#9fefff;font:600 12px system-ui;padding:4px 2px}',

    '.hbc-emojis{display:grid;grid-template-columns:repeat(6,1fr);gap:6px}',
    '.hbc-emojis button{height:40px;font-size:23px;border-radius:12px;border:1px solid #22f0ff55;',
    'background:rgba(34,240,255,.08);padding:0;touch-action:manipulation}',
    '.hbc-emojis button:active{background:rgba(34,240,255,.3);box-shadow:0 0 12px #22f0ff}',

    '.hbc-msgs{display:flex;gap:6px;overflow-x:auto;margin-top:8px;padding-bottom:2px;scrollbar-width:none}',
    '.hbc-msgs::-webkit-scrollbar{display:none}',
    '.hbc-msgs button{flex:0 0 auto;padding:8px 12px;border-radius:999px;border:1px solid #ff4fd8aa;',
    'background:rgba(255,79,216,.10);color:#ffd6f6;font:500 13px system-ui,sans-serif;white-space:nowrap}',
    '.hbc-msgs button:active{background:rgba(255,79,216,.35);box-shadow:0 0 12px #ff4fd8}',

    '.hbc-layer{position:fixed;inset:0;pointer-events:none;z-index:45;overflow:hidden}',
    '.hbc-bubble{position:absolute;transform:translateX(-50%);padding:6px 12px;border-radius:16px;',
    'background:rgba(8,10,28,.88);border:1.5px solid var(--c);color:#fff;white-space:nowrap;',
    'box-shadow:0 0 12px var(--c),inset 0 0 8px color-mix(in srgb,var(--c) 35%,transparent);',
    'font:600 13px system-ui,sans-serif;animation:hbc-float 2.6s ease-out forwards}',
    '.hbc-bubble.hbc-e{font-size:28px;padding:4px 12px}',
    '@keyframes hbc-float{0%{opacity:0;transform:translate(-50%,10px) scale(.6)}',
    '12%{opacity:1;transform:translate(-50%,0) scale(1.08)}20%{transform:translate(-50%,0) scale(1)}',
    '80%{opacity:1}100%{opacity:0;transform:translate(-50%,-28px)}}',
    '@media (prefers-reduced-motion:reduce){.hbc-bubble{animation-duration:2.6s;animation-name:hbc-fade}',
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
    btn.setAttribute('aria-label', 'Emoji र message');
    btn.addEventListener('click', toggle);

    pop = el('div', 'hbc-pop');
    var head = el('div', 'hbc-head');
    head.appendChild(el('span', '', 'प्रतिक्रिया'));
    var mute = el('button', '', muted ? 'अरूको देखाउनुस्' : 'अरूको लुकाउनुस्');
    mute.addEventListener('click', function () {
      muted = !muted;
      try { localStorage.setItem('hbchat_muted', muted ? '1' : '0'); } catch (e) {}
      mute.textContent = muted ? 'अरूको देखाउनुस्' : 'अरूको लुकाउनुस्';
      btn.classList.toggle('hbc-off', muted);
    });
    var close = el('button', '', '✕');
    close.addEventListener('click', hide);
    var right = el('span'); right.appendChild(mute); right.appendChild(close);
    head.appendChild(right);

    var grid = el('div', 'hbc-emojis');
    EMOJIS.forEach(function (e, i) {
      var b = el('button', '', e);
      b.addEventListener('click', function () { send('e', i); });
      grid.appendChild(b);
    });
    var msgs = el('div', 'hbc-msgs');
    MSGS.forEach(function (m, i) {
      var b = el('button', '', m);
      b.addEventListener('click', function () { send('m', i); });
      msgs.appendChild(b);
    });

    pop.appendChild(head); pop.appendChild(grid); pop.appendChild(msgs);
    btn.classList.toggle('hbc-off', muted);
    document.body.appendChild(layer);
    document.body.appendChild(btn);
    document.body.appendChild(pop);
  }

  function show() {
    pop.classList.add('hbc-open');
    clearTimeout(autoClose);
    autoClose = setTimeout(hide, 7000); // आफैं बन्द — खेलमा बाधा नहोस्
  }
  function hide() { pop.classList.remove('hbc-open'); clearTimeout(autoClose); }
  function toggle() { pop.classList.contains('hbc-open') ? hide() : show(); }

  function send(kind, idx) {
    var now = Date.now();
    if (now - lastSent < COOLDOWN_MS) return; // spam रोक्न
    lastSent = now;
    var payload = { c: opt.myColor(), k: kind, i: idx };
    opt.send(payload);
    receive(payload, true); // आफ्नो स्क्रिनमा तुरुन्तै देखाउने
    hide();
  }

  function receive(p, mine) {
    if (!p || !COLORS[p.c]) return;
    if (muted && !mine) return;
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
      // माथिका कार्डको माथि, तलका कार्डको तल — बोर्ड नढाक्न
      y = (r.top + r.height / 2 < innerHeight / 2) ? Math.max(4, r.top - 44) : r.bottom + 4;
    } else { // anchor नदिएमा: बटन नजिक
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
    setVisible: function (v) { // बोटसँग खेल्दा लुकाउन चाहे
      if (btn) btn.style.display = v ? '' : 'none';
      if (!v) hide();
    }
  };
})(window);
