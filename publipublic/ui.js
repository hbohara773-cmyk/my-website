(function(){
const $1=s=>document.querySelector(s),home=$1('#home');
document.head.insertAdjacentHTML('beforeend',`<style>
body{background:#0b0626}
#home{background:radial-gradient(60% 35% at 15% 12%,#ff2d9555,transparent),radial-gradient(60% 38% at 90% 35%,#00d5ff44,transparent),radial-gradient(80% 45% at 50% 85%,#7b3dff66,transparent),linear-gradient(180deg,#150a3d,#07031a)}
#home::before{content:"";position:absolute;inset:0;z-index:0;pointer-events:none;background-image:radial-gradient(#fff 1px,transparent 1.6px),radial-gradient(#ffd45a 1px,transparent 2px);background-size:61px 67px,97px 113px;opacity:.35;animation:sky 40s linear infinite}
@keyframes sky{to{background-position:61px 67px,-97px 113px}}
.logo span{text-shadow:0 1px 0 #0006,0 3px 0 #0007,0 6px 0 #0008,0 9px 0 #0009,0 14px 18px #000a,0 0 22px currentColor!important}
#hm{width:100%;display:grid;grid-template-columns:repeat(6,1fr);gap:14px 10px;margin-top:24px}
#home #hm>button{grid-column:span 2;margin:0;width:auto;height:126px;clip-path:none;border:2px solid #ffffff55;border-radius:22px;padding:6px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;text-align:center;color:#fff;font:inherit;background:linear-gradient(160deg,var(--a),var(--b));box-shadow:0 8px 0 var(--d),0 14px 20px #0009,inset 0 3px 0 #fff5;transition:transform .1s,box-shadow .1s}
#home #hm>button:nth-child(n+4){grid-column:span 3;height:112px}
#home #hm>button:active{transform:translateY(6px);box-shadow:0 2px 0 var(--d),inset 0 3px 0 #fff5}
#hm i{font-style:normal;font-size:40px;line-height:1.1;filter:drop-shadow(0 5px 3px #0008)}
#hm b{font-size:15px;text-shadow:0 2px 0 #0007}#hm small{font-size:11px;opacity:.85}
#wa{position:absolute!important;right:14px;bottom:18px;display:flex;align-items:center;gap:8px;padding:10px 16px 10px 12px;border-radius:30px;background:linear-gradient(135deg,#2ee67a,#0b8f4d);border:2px solid #fff8;color:#fff;font-weight:700;text-decoration:none;box-shadow:0 6px 0 #05572f,0 10px 22px #2ee67a66;z-index:2}

#home{justify-content:flex-start;gap:0;padding:0 12px;overflow:hidden;background:linear-gradient(180deg,#1b0a5e,#12084a 55%,#0d0638)}
#home::before{opacity:.15}#home::after,#home>.logo,#home>p{display:none}
#home>.hmimg{display:block;pointer-events:none;width:calc(100% + 24px);max-width:none;margin:0 -12px;flex:none}
#home>.hmtop{-webkit-mask-image:linear-gradient(#000 88%,transparent);mask-image:linear-gradient(#000 88%,transparent)}
#home>.hmbot{position:absolute;left:0;bottom:0;width:100%;margin:0;z-index:0;-webkit-mask-image:linear-gradient(transparent,#000 22%);mask-image:linear-gradient(transparent,#000 22%)}
#home #hm{margin-top:14px;gap:22px 10px}
#home #hm>button{height:148px;border:2px solid #ffe9a8aa;box-shadow:0 6px 0 var(--d),0 10px 20px #0009,0 0 14px var(--a),inset 0 3px 0 #fff5}
#home #hm>button:nth-child(n+4){height:150px}
#home #hm i{font-size:44px}#home #hm b{font-size:16px;white-space:nowrap}
#home #hm small{font-size:11px;opacity:1;background:#0004;border-radius:20px;padding:2px 10px;margin-top:3px;white-space:nowrap}
</style>`);
if(home){const grid=document.createElement('div');grid.id='hm';
const items=[...home.querySelectorAll('.mode'),home.querySelector('.vxb'),home.querySelector('.tour')];
const look=[['🎲','Pass & Play','Offline','#ff5aa8','#c3126b','#7a0843'],['🤝','Private Room','With Friends','#a56bff','#5a1fd0','#33107d'],['⚡','Quick Match','Online','#2ee66b','#0a9a3c','#05602a'],['🌀','Vortex Zone','Coin Arena','#1f9bff','#0a3fd0','#062a8a'],['🏆','Championship','Tournament','#ffac1f','#ec5b00','#9a3600']];
items.forEach((b,i)=>{if(!b)return;const[ic,n,s,a,c,d]=look[i];b.innerHTML=`<i>${ic}</i><b>${n}</b><small>${s}</small>`;b.style.cssText=`--a:${a};--b:${c};--d:${d}`;grid.appendChild(b)});
(home.querySelector(':scope>p')||home.lastElementChild).after(grid);
home.insertAdjacentHTML('afterbegin','<img class="hmimg hmtop" src="home-top.webp" alt="HB Ludo">');
home.insertAdjacentHTML('beforeend','<img class="hmimg hmbot" src="home-bottom.webp" alt="">');
home.insertAdjacentHTML('beforeend','<a id="wa" href="https://wa.me/9779868506386" target="_blank" rel="noopener" aria-label="Message us on WhatsApp"><svg width="24" height="24" viewBox="0 0 24 24" fill="#fff"><path d="M12 3a9 9 0 0 0-7.800 13.500L3 21l4.600-1.200A9 9 0 1 0 12 3z"/></svg>WhatsApp</a>')}
// Emergency Control message on the home menu
let stop={};const check=()=>fetch('/tour/api/status').then(r=>r.json()).then(j=>stop=j).catch(()=>{});check();setInterval(check,30000);
document.addEventListener('click',e=>{const b=e.target.closest('#hm>button');if(!b)return;const n=(b.querySelector('b')||{}).textContent,k={'Pass & Play':'offline','Private Room':'friends','Quick Match':'online'}[n];
if(k&&stop[k]){e.stopImmediatePropagation();e.preventDefault();openM('<h2>Temporarily unavailable</h2><p id="stm"></p><button class="btn" onclick="closeM()">OK</button>');document.getElementById('stm').textContent=stop.msg}},true);
// soft touch sound everywhere except the board and dice
let ac;document.addEventListener('pointerdown',e=>{const t=e.target;if(t.closest('canvas,.die,#dice'))return;if(!t.closest('button,a,input,select,label,[onclick]'))return;
try{ac=ac||new(window.AudioContext||webkitAudioContext)();ac.resume();const o=ac.createOscillator(),g=ac.createGain(),n=ac.currentTime;o.frequency.setValueAtTime(740,n);o.frequency.exponentialRampToValueAtTime(1180,n+.05);g.gain.setValueAtTime(.09,n);g.gain.exponentialRampToValueAtTime(.001,n+.08);o.connect(g);g.connect(ac.destination);o.start(n);o.stop(n+.09)}catch(x){}},true);
})();
