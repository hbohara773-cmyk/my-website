(function(){
const $1=s=>document.querySelector(s),home=$1('#home');
// ---------- logo र board (फोटो बिना, SVG) ----------
function heroArt(){
const L=[[46,'M0 0V60L16 76H46','#ff2d75'],[123,'M0 0V58L18 76H38L56 58V0','#17c964'],[210,'M0 0H34L56 22V54L34 76H0Z','#ffb000'],[297,'M18 0H38L56 18V58L38 76H18L0 58V18Z','#1ea7ff']];
const P=(d,c,w,more)=>`<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="square" stroke-linejoin="miter" ${more||''}/>`;
const letters=L.map(([x,d,c],i)=>`<g transform="translate(${x} 80)"><g class="in" style="--t:${i*.12}s"><g transform="translate(0 7)">${P(d,'#05021a',19)}</g><g transform="translate(0 3)">${P(d,'#8a5a14',18)}</g>${P(d,'url(#hbAu)',17)}${P(d,'#160a3f',7)}<path class="run" style="--t:${-i*.9}s" d="${d}" pathLength="100" fill="none" stroke="${c}" stroke-width="4.500" stroke-linecap="round" stroke-dasharray="34 66"/></g></g>`).join('');
return `<div id="hero" role="img" aria-label="HB Ludo. Roll. Race. Rule the board."><svg viewBox="0 0 400 200" aria-hidden="true"><defs><linearGradient id="hbAu" gradientUnits="userSpaceOnUse" x1="0" y1="-9" x2="0" y2="85"><stop offset="0" stop-color="#fffdf2"/><stop offset=".45" stop-color="#ffdc7a"/><stop offset=".55" stop-color="#c8901f"/><stop offset="1" stop-color="#ffe9a8"/></linearGradient></defs>
<g class="in" style="--t:.5s"><path d="M108 48H164M236 48H276" stroke="#ffdc7a" stroke-width="1.500" opacity=".7"/><g fill="none" stroke="#ffe9a8" stroke-width="4" stroke-linejoin="miter"><path d="M177 38V58M191 38V58M177 48H191"/><path d="M208 38V58H217L223 53L217 48H208M217 48L222 43L217 38H208"/></g></g>
${letters}
<text x="200" y="189" text-anchor="middle" textLength="250" lengthAdjust="spacing" font-family="Fredoka,system-ui,sans-serif" font-size="13" font-weight="500" fill="#d9d2ff">Roll. Race. Rule the board.</text></svg></div>`}
function floorArt(){
// पूरा 15x15 board, तिर्छो (isometric) दृश्य
const k=12,CY=132,pt=(u,v,z)=>(200+(u-v)*k).toFixed(1)+' '+(CY+(u+v-15)*k*.55+(z||0)).toFixed(1);
const poly=(a,f,c,w)=>`<path d="M${a.join('L')}Z" fill="${f}" stroke="${c||'#5b4bb0'}" stroke-width="${w||.7}" stroke-linejoin="round"/>`;
const box=(u,v,w,h,f,c,sw)=>poly([pt(u,v),pt(u+w,v),pt(u+w,v+h),pt(u,v+h)],f,c,sw);
const R='#ff2d75',G='#17c964',Y='#ffb000',B='#1ea7ff';
let b=poly([pt(0,15),pt(15,15),pt(15,15,13),pt(0,15,13)],'#1b0f52','#c8901f',1)+poly([pt(15,0),pt(15,15),pt(15,15,13),pt(15,0,13)],'#110838','#c8901f',1)+box(0,0,15,15,'#1d1257','#ffdc7a',1.6);
[[0,0,R],[9,0,G],[9,9,Y],[0,9,B]].forEach(([u,v,c])=>{b+=box(u+.3,v+.3,5.4,5.4,c+'40',c,2)+box(u+1.4,v+1.4,3.2,3.2,'#120a3d',c,1);[[2.3,2.3],[3.7,2.3],[2.3,3.7],[3.7,3.7]].forEach(([i,j])=>{const[x,y]=pt(u+i,v+j).split(' ');b+=`<ellipse cx="${x}" cy="${y}" rx="6" ry="3.400" fill="${c}"/>`})});
T.forEach(([c,r])=>b+=box(c,r,1,1,'#251869'));
for(let i=1;i<6;i++)b+=box(i,7,1,1,R+'cc')+box(14-i,7,1,1,Y+'cc')+box(7,i,1,1,G+'cc')+box(7,14-i,1,1,B+'cc');
b+=poly([pt(6,6),pt(7.5,7.5),pt(6,9)],R)+poly([pt(6,6),pt(9,6),pt(7.5,7.5)],G)+poly([pt(9,6),pt(9,9),pt(7.5,7.5)],Y)+poly([pt(6,9),pt(7.5,7.5),pt(9,9)],B);
// गोटीहरू बाटोमा विस्तारै दौडिन्छन्
const road='M'+T.map(([c,r])=>pt(c+.5,r+.5)).join('L')+'Z';
const token=(c,i)=>`<g><ellipse rx="8" ry="4" fill="#0008"/><path d="M0 0L-7-14A8.500 8.500 0 1 1 7-14Z" fill="${c}" stroke="#fff" stroke-width="1.500" stroke-linejoin="round"/><circle cy="-18" r="3" fill="#fff"/><animateMotion dur="26s" begin="-${i*6.5}s" repeatCount="indefinite" path="${road}"/></g>`;
return `<div id="floor" aria-hidden="true"><svg viewBox="0 0 400 250">${b}${[R,G,Y,B].map(token).join('')}</svg></div>`}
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
/* ---- कोडबाट बनेको logo र board ---- */
#home>#hero{display:block;width:400px;flex:none;margin:0 -12px;aspect-ratio:400/200;pointer-events:none}
#hero svg{display:block;width:100%;height:100%}
#hero .in{animation:hbIn .9s cubic-bezier(.2,.8,.2,1) both;animation-delay:var(--t)}
#hero .run{animation:hbRun 3.6s linear infinite;animation-delay:var(--t)}
#home>#floor{flex:1;min-height:0;width:100%;margin:8px 0 66px;pointer-events:none}
#floor svg{display:block;width:100%;height:100%}
#home>#floor{container-type:size}
@container (max-height:90px){#floor svg{display:none}}
@keyframes hbIn{from{opacity:0;transform:translateY(14px)}to{opacity:1;transform:none}}
@keyframes hbRun{to{stroke-dashoffset:-100}}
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
