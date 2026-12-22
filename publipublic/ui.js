(function(){
const $1=s=>document.querySelector(s),home=$1('#home');
// ---------- logo र board (फोटो बिना, SVG) ----------
function heroArt(){
// अक्षरहरू path बाट बनेका छन्, त्यसैले font ढिलो आए पनि काटिँदैन / बिग्रँदैन
const L=[[48,'M0 0V76H40','#ff2d8a','#ff8cc6','#8c0a52'],[122,'M0 0V48A28 28 0 0 0 56 48V0','#35d92b','#a4ff7a','#0c6b12'],[210,'M0 0H16C66 0 66 76 16 76H0Z','#ffc400','#ffe96b','#9a5a00'],[293,'M32 0C76 0 76 76 32 76S-12 0 32 0Z','#14b4ff','#86e4ff','#0650a8']];
const P=(d,c,w,y)=>`<path d="${d}" transform="translate(0 ${y||0})" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const letters=L.map(([x,d,c,h,k],i)=>`<g transform="translate(${x} 86)"><g class="drop" style="--t:${i*.13}s"><g class="bob" style="--w:${1.2+i*.18}s">${P(d,'#0c0533',40,11)}${P(d,'#fff',36)}${P(d,k,29,6)}${P(d,k,29,3)}${P(d,c,27)}<g transform="translate(-3 -3)">${P(d,h,7)}</g></g></g></g>`).join('');
const star=(x,y,r,w)=>`<g transform="translate(${x} ${y}) scale(${r})"><path class="star" style="--w:${w}s" d="M0-10Q1.500-1.500 10 0Q1.500 1.500 0 10Q-1.500 1.500-10 0Q-1.500-1.500 0-10Z" fill="#fff6c2"/></g>`;
const cube=(x,y,d)=>`<div class="cube" style="left:${x}px;top:${y}px;--p:radial-gradient(circle,#1b0a5e 60%,transparent 65%);animation-delay:${d}s">${'<i></i>'.repeat(6)}</div>`;
return `<div id="hero" role="img" aria-label="HB Ludo. Roll. Race. Rule the board."><div class="rays"></div>${cube(20,30,0)}${cube(252,19,-4)}
<svg viewBox="0 0 400 232" aria-hidden="true"><defs><linearGradient id="hbG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff3a0"/><stop offset=".55" stop-color="#ffc21f"/><stop offset="1" stop-color="#e57c00"/></linearGradient></defs>
<g transform="translate(200 4)"><g class="crown"><path d="M-27 30L-33 4L-14 16L0-2L14 16L33 4L27 30Z" fill="url(#hbG)" stroke="#8a4300" stroke-width="2.500" stroke-linejoin="round"/><circle cx="-33" cy="4" r="4" fill="#ff4d9d"/><circle cy="-2" r="4.500" fill="#4de1ff"/><circle cx="33" cy="4" r="4" fill="#7dff5a"/><circle cy="21" r="4" fill="#e3245b"/></g></g>
<g transform="translate(16 12) scale(.92)">${letters}</g>
<g transform="translate(150 37)"><g class="drop" style="--t:.55s"><rect y="5" width="100" height="37" rx="13" fill="#7a3400"/><rect width="100" height="37" rx="13" fill="url(#hbG)" stroke="#fff" stroke-width="3"/><g fill="none" stroke="#7a0f55" stroke-width="6.500" stroke-linecap="round" stroke-linejoin="round"><path d="M25 9V28M41 9V28M25 18.500H41"/><path d="M59 9V28H68C78 28 78 18.500 68 18.500H59H67C76 18.500 76 9 67 9Z"/></g></g></g>
<g transform="translate(62 200)"><rect width="276" height="28" rx="14" fill="#120743" stroke="url(#hbG)" stroke-width="2.500"/><text x="138" y="19.500" text-anchor="middle" textLength="236" lengthAdjust="spacingAndGlyphs" font-family="Fredoka,system-ui,sans-serif" font-size="15" font-weight="700" fill="#fff">Roll. Race. Rule the board.</text></g>
${star(30,104,.9,0)}${star(378,112,.7,.8)}${star(108,48,.6,1.5)}${star(304,196,.55,.4)}${star(40,190,.5,1.9)}</svg></div>`}
function floorArt(){
// 15x15 को ludo board लाई perspective मा कोर्ने
const W0=186,W1=440,Y0=62,Y1=168;
const pt=(u,v)=>{const t=v/15,w=W0*W1/(W1-t*(W1-W0));return (200+(u/15-.5)*w).toFixed(1)+' '+(Y0+(Y1-Y0)*t*w/W1).toFixed(1)};
const poly=(a,f,s)=>`<path d="M${a.map(p=>pt(p[0],p[1])).join('L')}Z" fill="${f}" stroke="${s||'#2a176e'}" stroke-width=".8"/>`;
const box=(u,v,w,h,f)=>poly([[u,v],[u+w,v],[u+w,v+h],[u,v+h]],f);
const R='#ff3f5e',G='#2fce62',Y='#ffc81f',B='#2a9bff';
let b=box(-.4,-.4,15.8,15.8,'#ffd45a')+box(0,0,15,15,'#fff');
[[0,0,R],[9,0,G],[9,9,Y],[0,9,B]].forEach(([u,v,c])=>{b+=box(u,v,6,6,c)+box(u+1,v+1,4,4,'#fff');[[1.5,1.5],[3.3,1.5],[1.5,3.3],[3.3,3.3]].forEach(([i,j])=>b+=box(u+i,v+j,1.2,1.2,c))});
for(let i=0;i<6;i++)for(let j=0;j<3;j++){const mid=j==1&&i>0;b+=box(i,6+j,1,1,mid?R:'#fff')+box(9+(5-i),6+j,1,1,mid?Y:'#fff')+box(6+j,i,1,1,mid?G:'#fff')+box(6+j,9+(5-i),1,1,mid?B:'#fff')}
b+=poly([[6,6],[7.5,7.5],[6,9]],R)+poly([[6,6],[9,6],[7.5,7.5]],G)+poly([[9,6],[9,9],[7.5,7.5]],Y)+poly([[6,9],[7.5,7.5],[9,9]],B);
const pawn=(x,y,k,c,l,d,w)=>`<g transform="translate(${x} ${y}) scale(${k})"><ellipse rx="21" ry="6" fill="#0006"/><g class="pawn" style="--w:${w}s"><path d="M-18-2Q-18-11-9-13Q-4-24-6-36H6Q4-24 9-13Q18-11 18-2Q10 4 0 4T-18-2Z" fill="${c}" stroke="${d}" stroke-width="2"/><ellipse cy="-36" rx="10" ry="3.500" fill="${d}"/><circle cy="-48" r="13" fill="${c}" stroke="${d}" stroke-width="2"/><ellipse cx="-4.500" cy="-53" rx="4.500" ry="3.500" fill="${l}"/><path d="M-11-6Q-5-13-3-28" fill="none" stroke="${l}" stroke-width="3" stroke-linecap="round"/></g></g>`;
return `<div id="floor" aria-hidden="true"><svg viewBox="0 0 400 150"><defs><radialGradient id="hbF"><stop offset="0" stop-color="#ffd45a" stop-opacity=".75"/><stop offset=".45" stop-color="#c03bff" stop-opacity=".4"/><stop offset="1" stop-color="#7b3dff" stop-opacity="0"/></radialGradient></defs><ellipse cx="200" cy="66" rx="230" ry="66" fill="url(#hbF)"/>${b}
${pawn(38,100,1,'#1d7dff','#a8d8ff','#083a94',0)}${pawn(84,90,.68,'#f4294d','#ffb0bd','#8a0520',.8)}${pawn(318,82,.68,'#18b84a','#a9ffc2','#05662a',1.6)}${pawn(365,86,1,'#ffb300','#fff0a8','#9a5a00',2.4)}</svg></div>`}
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
#home #hm{margin-top:14px;gap:22px 10px}
#home #hm>button{height:148px;border:2px solid #ffe9a8aa;box-shadow:0 6px 0 var(--d),0 10px 20px #0009,0 0 14px var(--a),inset 0 3px 0 #fff5}
#home #hm>button:nth-child(n+4){height:150px}
#home #hm i{font-size:44px}#home #hm b{font-size:16px;white-space:nowrap}
#home #hm small{font-size:11px;opacity:1;background:#0004;border-radius:20px;padding:2px 10px;margin-top:3px;white-space:nowrap}
/* ---- कोडबाट बनेको header, logo र तलको board ---- */
#home>#hero{display:block;width:400px;flex:none;margin:0 -12px;aspect-ratio:400/232;pointer-events:none}
#hero svg,#floor svg{display:block;width:100%;height:100%;overflow:visible}
#hero .rays{position:absolute;left:50%;top:118px;width:520px;height:520px;margin:-260px 0 0 -260px;border-radius:50%;background:repeating-conic-gradient(#ffd45a2e 0 7deg,transparent 7deg 22.5deg);-webkit-mask:radial-gradient(closest-side,#000 15%,transparent 75%);mask:radial-gradient(closest-side,#000 15%,transparent 75%);animation:hbTurn 40s linear infinite}
#hero svg{position:relative}
#hero svg *,#floor svg *{transform-box:fill-box;transform-origin:50% 100%}
#hero .drop{animation:hbDrop .8s cubic-bezier(.3,.7,.4,1) both;animation-delay:var(--t)}
#hero .bob{animation:hbBob 2.8s ease-in-out infinite;animation-delay:var(--w)}
#hero .crown{animation:hbCrown 3.2s ease-in-out infinite}
#hero .star{transform-origin:50% 50%;animation:hbStar 2.4s ease-in-out infinite;animation-delay:var(--w)}
.cube{position:absolute;width:28px;height:28px;transform-style:preserve-3d;animation:hbCube 9s linear infinite}
.cube i{position:absolute;inset:0;border-radius:6px;border:1px solid #c9c3ee;background-color:#fff;background-repeat:no-repeat;background-size:7px 7px}
.cube i:nth-child(1){transform:translateZ(14px);background-image:var(--p);background-position:50% 50%}
.cube i:nth-child(2){transform:rotateY(180deg) translateZ(14px);background-image:var(--p),var(--p),var(--p),var(--p),var(--p),var(--p);background-position:20% 15%,80% 15%,20% 50%,80% 50%,20% 85%,80% 85%}
.cube i:nth-child(3){transform:rotateY(90deg) translateZ(14px);background-image:var(--p),var(--p),var(--p);background-position:15% 15%,50% 50%,85% 85%}
.cube i:nth-child(4){transform:rotateY(-90deg) translateZ(14px);background-image:var(--p),var(--p),var(--p),var(--p);background-position:20% 20%,80% 20%,20% 80%,80% 80%}
.cube i:nth-child(5){transform:rotateX(90deg) translateZ(14px);background-image:var(--p),var(--p);background-position:20% 20%,80% 80%}
.cube i:nth-child(6){transform:rotateX(-90deg) translateZ(14px);background-image:var(--p),var(--p),var(--p),var(--p),var(--p);background-position:18% 18%,82% 18%,50% 50%,18% 82%,82% 82%}
#home>#floor{position:absolute;left:0;bottom:0;width:100%;aspect-ratio:400/150;z-index:0;pointer-events:none}
#floor .pawn{animation:hbHop 3.2s ease-in-out infinite;animation-delay:var(--w)}
@keyframes hbTurn{to{transform:rotate(360deg)}}
@keyframes hbDrop{0%{opacity:0;transform:translateY(-46px) scale(.9,1.12)}55%{opacity:1;transform:translateY(0) scale(1.14,.84)}75%{transform:translateY(-9px) scale(.96,1.05)}100%{opacity:1;transform:none}}
@keyframes hbBob{0%,55%,100%{transform:none}68%{transform:translateY(-9px) scale(.97,1.04)}82%{transform:translateY(0) scale(1.05,.94)}}
@keyframes hbCrown{0%,100%{transform:rotate(-6deg)}50%{transform:translateY(-4px) rotate(6deg)}}
@keyframes hbStar{0%,100%{opacity:.15;transform:scale(.4)}50%{opacity:1;transform:scale(1)}}
@keyframes hbCube{from{transform:rotateX(-25deg) rotateY(0) rotateZ(0)}to{transform:rotateX(335deg) rotateY(360deg) rotateZ(360deg)}}
@keyframes hbHop{0%,70%,100%{transform:none}76%{transform:scale(1.12,.86)}85%{transform:translateY(-16px) scale(.94,1.08)}94%{transform:scale(1.1,.9)}}
@media (prefers-reduced-motion:reduce){#hero *,#floor *{animation:none!important}}
</style>`);
if(home){const grid=document.createElement('div');grid.id='hm';
const items=[...home.querySelectorAll('.mode'),home.querySelector('.vxb'),home.querySelector('.tour')];
const look=[['🎲','Pass & Play','Offline','#ff5aa8','#c3126b','#7a0843'],['🤝','Private Room','With Friends','#a56bff','#5a1fd0','#33107d'],['⚡','Quick Match','Online','#2ee66b','#0a9a3c','#05602a'],['🌀','Vortex Zone','Coin Arena','#1f9bff','#0a3fd0','#062a8a'],['🏆','Championship','Tournament','#ffac1f','#ec5b00','#9a3600']];
items.forEach((b,i)=>{if(!b)return;const[ic,n,s,a,c,d]=look[i];b.innerHTML=`<i>${ic}</i><b>${n}</b><small>${s}</small>`;b.style.cssText=`--a:${a};--b:${c};--d:${d}`;grid.appendChild(b)});
(home.querySelector(':scope>p')||home.lastElementChild).after(grid);
home.insertAdjacentHTML('afterbegin',heroArt());
home.insertAdjacentHTML('beforeend',floorArt());
home.insertAdjacentHTML('beforeend','<a id="wa" href="https://wa.me/9779868506386" target="_blank" rel="noopener" aria-label="Message us on WhatsApp"><svg width="24" height="24" viewBox="0 0 24 24" fill="#fff"><path d="M12 3a9 9 0 0 0-7.800 13.500L3 21l4.600-1.200A9 9 0 1 0 12 3z"/></svg>WhatsApp</a>')}
// Emergency Control message on the home menu
let stop={};const check=()=>fetch('/tour/api/status').then(r=>r.json()).then(j=>stop=j).catch(()=>{});check();setInterval(check,30000);
document.addEventListener('click',e=>{const b=e.target.closest('#hm>button');if(!b)return;const n=(b.querySelector('b')||{}).textContent,k={'Pass & Play':'offline','Private Room':'friends','Quick Match':'online'}[n];
if(k&&stop[k]){e.stopImmediatePropagation();e.preventDefault();openM('<h2>Temporarily unavailable</h2><p id="stm"></p><button class="btn" onclick="closeM()">OK</button>');document.getElementById('stm').textContent=stop.msg}},true);
// soft touch sound everywhere except the board and dice
let ac;document.addEventListener('pointerdown',e=>{const t=e.target;if(t.closest('canvas,.die,#dice'))return;if(!t.closest('button,a,input,select,label,[onclick]'))return;
try{ac=ac||new(window.AudioContext||webkitAudioContext)();ac.resume();const o=ac.createOscillator(),g=ac.createGain(),n=ac.currentTime;o.frequency.setValueAtTime(740,n);o.frequency.exponentialRampToValueAtTime(1180,n+.05);g.gain.setValueAtTime(.09,n);g.gain.exponentialRampToValueAtTime(.001,n+.08);o.connect(g);g.connect(ac.destination);o.start(n);o.stop(n+.09)}catch(x){}},true);
})();
