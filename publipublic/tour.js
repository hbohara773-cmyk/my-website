(function(){
const S=document.getElementById('tour'),E=v=>esc(v==null?'':v),TABS=['All','Live','Upcoming','Registration Open','Completed'];
let rows=[],me=null,tab='All',ac;
const beep=()=>{};
document.head.insertAdjacentHTML('beforeend','<style>.tt{display:flex;gap:6px;overflow-x:auto;width:100%;flex:none}.tt button,.tk{font:inherit;color:#fff;border:1px solid #ffd45a66;background:#1b0f3d}.tt button{padding:9px 14px;border-radius:20px;white-space:nowrap}.tt button.on{background:#ffd45a;color:#1b0f3d}.tk{width:100%;text-align:left;padding:14px 16px;border-radius:6px 22px;border-left:6px solid #ffd45a;transition:transform .12s}.tk:active{transform:scale(.97)}.tk b{display:block;font-size:19px}.tl{width:100%;overflow-y:auto;display:flex;flex-direction:column;gap:10px}</style>');
const label=s=>s=='open'?'Registration Open':s[0].toUpperCase()+s.slice(1);
const when=t=>t?new Date(t).toLocaleString('en',{dateStyle:'medium',timeStyle:'short'}):'Date to be announced';
async function call(path,body){const u=window.firebase&&firebase.apps.length&&firebase.auth().currentUser,h={'content-type':'application/json'};if(u)h.Authorization='Bearer '+await u.getIdToken();
const r=await fetch('/tour/api/'+path,{method:body?'POST':'GET',headers:h,body:body&&JSON.stringify(body)}),j=await r.json().catch(()=>({}));if(!r.ok)throw new Error(j.error||'Request failed');return j}
function draw(){const list=rows.filter(t=>tab=='All'||label(t.status)==tab),sx=(S.querySelector('.tt')||{}).scrollLeft||0;
S.innerHTML=`<div class="row"><button class="ib" onclick="show('home')">←</button><h2>Tournament</h2></div><div class="tt">${TABS.map(n=>`<button class="${n==tab?'on':''}" data-tab="${n}">${n}</button>`).join('')}</div><div class="tl">${list.map(t=>`<button class="tk" data-id="${t.id}"><b>${E(t.name)}</b><span class="pill">${label(t.status)}</span>${t.notice?`<p class="bio">${E(t.notice)}</p>`:''}${info(t)}</button>`).join('')||'<div class="card">No tournament available right now.</div>'}</div>`;S.querySelector('.tt').scrollLeft=sx}
async function open(){draw();try{rows=(await call('list')).rows;draw()}catch(e){toast(e.message)}}
async function detail(id){try{rows=(await call('list')).rows}catch(e){}const t=rows.find(x=>x.id==id);me=null;if(fbUser)try{me=await call('me')}catch(e){toast(e.message)}
const mine=me&&me.regs.find(r=>r.tid==id);
if(mine)return hub(id,'Info');
let ms=[];try{ms=(await call('matches?id='+id)).rows}catch(e){}
const my=me&&ms.find(m=>!m.done&&m.players.some(p=>p.uid===me.uid));
openM(`<h2>${E(t.name)}</h2>${info(t)}${my&&t.status=='live'?`<button class="btn" onclick="tourPlay('${my.code}')">Play my match</button>`:''}${ms.map(m=>`<small>Round ${m.round}${m.done?' result':''}: ${m.players.map((p,i)=>(m.done?i+1+'. ':'')+E(p.name)).join(', ')}</small>`).join('')}<p style="white-space:pre-wrap;max-height:30vh;overflow:auto">${E(t.notice)}\n\nPrize: ${E(t.prize||'To be announced')}\n\nRules:\n${E(t.rules||'To be announced')}</p>${mine?`<b>Your registration: ${E(mine.status)}</b>`:t.status=='open'?`<small>Tapping Register means you accept the rules.</small><button class="btn" data-join="${id}">Register</button>`:''}<button class="btn" onclick="closeM()">Close</button>`)}
async function hub(id,at){const t=rows.find(x=>x.id==id);let pl=[],ms=[];try{pl=(await call('players?id='+id)).rows;ms=(await call('matches?id='+id)).rows}catch(e){toast(e.message)}
const my=ms.find(m=>!m.done&&m.players.some(p=>p.uid===me.uid)),you=u=>u===me.uid,line=(n,p,x)=>`<div class="pr${you(p.uid)?' you':''}"><b>${n}</b><span>${you(p.uid)?'YOU':E(p.name)}<br><small>ID ${E(p.uid)}</small></span><small>${x||''}</small></div>`;
const pts={},ptv=String(t.points||'10,7,4,1').split(',').map(Number);pl.forEach((p,i)=>pts[p.uid]={p,n:0,w:0,m:0,seed:i+1});
ms.filter(m=>m.done).forEach(m=>m.players.forEach((p,k)=>{const x=pts[p.uid];if(x){x.n+=ptv[k]||0;x.m++;if(!k)x.w++}}));
const table=Object.values(pts).sort((a,b)=>b.n-a.n||b.w-a.w||a.seed-b.seed).map((x,i)=>line('#'+(i+1),x.p,x.n+' pts<br>'+x.w+'W / '+x.m+' played')).join('');
const end=(t.live_at||t.start)+(t.checkin||10)*60000,open=t.status==='live'&&!my;
const body={Standings:table,Info:`<p>ID T-${t.id} · ${label(t.status)}</p>${info(t)}<p>${E(t.notice)}</p><p>Prize: ${E(t.prize||'To be announced')}</p>`,
Rules:`<p style="white-space:pre-wrap">${E(t.rules||'To be announced')}</p>`,
Players:pl.map((p,i)=>line('#'+(i+1),p,E(p.status))).join(''),
Matches:ms.map((m,i)=>`<h4>Round ${m.round}, match ${i+1}${m.done?' (result)':''}</h4>`+m.players.map((p,k)=>line(m.done?k+1:'•',p)).join('')).join('')||'<p>Matches appear here when the tournament starts.</p>'};
S.innerHTML=`<div class="row"><button class="ib" id="hb">←</button><h2>${E(t.name)}</h2></div><div class="tt">${Object.keys(body).map(n=>`<button class="${n==at?'on':''}" data-hub="${n}">${n}</button>`).join('')}</div><div class="tl">${open?`<button class="btn" id="hc">Join game</button><b id="hw">${Date.now()<end?'Joining is open for '+Math.ceil((end-Date.now())/60000)+' more min':'Joining time is over'}</b>`:''}${my&&t.status=='live'?`<button class="btn" id="hp">Play my match</button>`:''}<div>${body[at]}</div></div>`;
document.getElementById('hb').onclick=draw;const hc=document.getElementById('hc');if(hc)hc.onclick=()=>{hc.disabled=true;const wait=async()=>{if(!hc.isConnected||!S.classList.contains('on'))return;try{const r=await call('checkin',{tid:+id});if(r.code)return tourPlay(r.code);document.getElementById('hw').textContent=r.waiting+' player(s) waiting. Starts at 4 players, or in '+r.next+'s with 2 or more.';setTimeout(wait,4000)}catch(e){toast(e.message);hc.disabled=false}};wait()};const hp=document.getElementById('hp');if(hp)hp.onclick=()=>tourPlay(my.code);
S.querySelectorAll('[data-hub]').forEach(b=>b.onclick=()=>{beep();hub(id,b.dataset.hub)})}
document.head.insertAdjacentHTML('beforeend','<style>.pr{display:flex;gap:10px;align-items:center;text-align:left;padding:9px 12px;margin:6px 0;border-radius:12px;background:#ffffff10}.pr span{flex:1}.pr.you{background:#ffd45a33;border:2px solid #ffd45a;font-weight:700}</style>');
function join(id){if(!fbUser){openM('<p>Log in first to register.</p><button class="btn" onclick="google()">G&nbsp; Continue with Google</button><button class="btn" onclick="closeM()">Cancel</button>');return}
const t=rows.find(x=>x.id==id);if(!me){toast('Please try again');return}
call('profile').then(p=>{saved=p;if(p.age&&(!t.need_mobile||p.mobile)&&(!t.need_district||p.district))return send(id,true);form(id,t)}).catch(e=>toast(e.message))}
function form(id,t){
openM(`<h2>Register</h2><p style="word-break:break-all">${E(me.name)}<br>UID ${E(me.uid)}<br>${E(me.email)}</p>${t.need_mobile&&!saved.mobile?'<input id="tm" inputmode="tel" placeholder="Mobile number">':''}${t.need_district&&!saved.district?['Province','District','Palika'].map((n,i)=>`<input id="a${i}" placeholder="Search ${n}" autocomplete="off"><div class="dd" id="l${i}" hidden></div>`).join('')+'<input id="tw" inputmode="numeric" pattern="[0-9]*" maxlength="2" placeholder="Ward number">':''}${saved.age?'':'<input id="ta" type="number" placeholder="Age"><input id="tg" placeholder="Guardian name (under 18: confirms permission)">'}<label><input id="tr" type="checkbox" style="width:auto"> I accept the rules</label><button class="btn" data-send="${id}">Submit</button><button class="btn" onclick="closeM()">Cancel</button>`);if(t.need_district&&!saved.district)address()}
let saved={};
async function send(id,direct){const v=i=>(document.getElementById(i)||{}).value;let district=saved.district;
if(document.getElementById('a2')){const p=places.find(x=>x.label===v('a2')),w=+v('tw');if(!p||p.district!==v('a1')||p.province!==v('a0'))return toast('Select province, district and palika from the list');if(!p.wards.includes(w))return toast('Enter a ward from 1 to '+p.wards.length);district=p.name+'-'+w+', '+p.district+', '+p.province}
try{await call('register',{tid:+id,mobile:v('tm')||saved.mobile,district,age:v('ta')||saved.age,guardian:v('tg')||saved.guardian,accept:direct||document.getElementById('tr').checked});closeM();await open();const t=rows.find(x=>x.id==id);openM(`<h2>Registration successful</h2><p>${E(t.name)}</p>${cd(t)}<button class="btn" onclick="closeM()">OK</button>`);poll()}catch(e){toast(e.message)}}
document.addEventListener('click',e=>{const b=e.target.closest('[data-tab],[data-id],[data-join],[data-send]');if(!b)return;beep();const d=b.dataset;if(d.tab){tab=d.tab;draw()}else if(d.id)detail(d.id);else if(d.join)join(d.join);else send(d.send)});
let places=[];
async function address(){try{if(!places.length){const d=await(await fetch('https://cdn.jsdelivr.net/gh/anilkumarthakur60/nepal-administrative-divisions-json@main/data/nepal-locations.min.json')).json();
d.forEach(p=>p.districts.forEach(q=>q.municipalities.forEach(m=>places.push({province:p.name,district:q.name,name:m.name,label:m.name+' ('+q.name+')',wards:m.wards}))))}}catch(e){return toast('Could not load the address list. Try again.')}
const a=[0,1,2].map(i=>document.getElementById('a'+i));if(!a[0])return;
const fill=(i,l)=>a[i].opts=[...new Set(l)];
const menu=i=>{const q=a[i].value.toLowerCase(),box=document.getElementById('l'+i);box.hidden=false;box.innerHTML=(a[i].opts||[]).filter(x=>x.toLowerCase().includes(q)).slice(0,80).map(x=>`<button type="button">${E(x)}</button>`).join('')||'<button type="button" disabled>No match</button>';
box.onclick=e=>{const b=e.target.closest('button');if(!b||b.disabled)return;a[i].value=b.textContent;a[i].oninput();box.hidden=true}};
const upd=()=>{const pv=places.some(x=>x.province===a[0].value)?a[0].value:'',ds=places.some(x=>x.district===a[1].value)?a[1].value:'';fill(0,places.map(x=>x.province));fill(1,places.filter(x=>!pv||x.province===pv).map(x=>x.district));fill(2,places.filter(x=>(!pv||x.province===pv)&&(!ds||x.district===ds)).map(x=>x.label))};
a[0].oninput=()=>{a[1].value=a[2].value='';upd()};
a[1].oninput=()=>{const p=places.find(x=>x.district===a[1].value);if(p)a[0].value=p.province;a[2].value='';upd()};
a[2].oninput=()=>{const p=places.find(x=>x.label===a[2].value);if(p){a[0].value=p.province;a[1].value=p.district;upd()}};upd();a.forEach((el,i)=>{el.onfocus=()=>{a.forEach((_,k)=>document.getElementById('l'+k).hidden=true);menu(i);el.scrollIntoView({block:'start'})};el.addEventListener('input',()=>menu(i))})}
const pool=t=>t.prize_rs>0?`<div class="pool"><i>🏆</i><span><small>PRIZE POOL</small><b>Rs ${(+t.prize_rs).toLocaleString('en-IN')}</b></span><i>💰</i></div>`:'';
document.head.insertAdjacentHTML('beforeend','<style>.pool{display:flex;align-items:center;justify-content:space-between;gap:10px;margin:10px 0;padding:12px 16px;border-radius:18px;border:2px solid #fff3b0;background:linear-gradient(110deg,#b86b00,#ffc93c 30%,#fff1a8 50%,#ffc93c 70%,#b86b00);background-size:250% 100%;animation:poolShine 3s linear infinite;box-shadow:0 0 18px #ffc93c88,0 5px 0 #6b3b00;color:#2a1300;text-align:center}.pool i{font-style:normal;font-size:32px}.pool span{flex:1}.pool small{display:block;font-size:12px;font-weight:700;letter-spacing:4px}.pool b{display:block;font-size:30px;line-height:1.2;color:#2a1300;text-shadow:0 1px 0 #fff8}@keyframes poolShine{from{background-position:100% 0}to{background-position:-150% 0}}</style>');
const regDt=n=>new Date(n).toLocaleString('en',{weekday:'short',month:'short',day:'numeric',hour:'numeric',minute:'2-digit'});
const regBox=t=>{if((!t.reg_open&&!t.reg_close)||['completed','cancelled'].includes(t.status))return'';const now=Date.now();
const [c,h]=t.reg_close&&now>=t.reg_close?['#ff5c7a','🔒 Registration बन्द भयो']:t.status==='open'?['#33ff88','✅ Registration खुला छ']:t.reg_open>now?['#2fd8f0','🕒 Registration खुल्न बाँकी']:['#ffd45a','📝 Registration'];
const row=(l,n)=>n?`<div style="display:flex;justify-content:space-between;flex-wrap:wrap;gap:4px;font-size:13px;margin-top:4px"><span>${l}</span><b>${regDt(n)}</b></div>`:'';
return`<div style="margin:8px 0;padding:10px 12px;border-radius:14px;border:1px solid ${c};background:${c}1a;text-align:left"><b style="color:${c}">${h}</b>${row('खुल्ने मिति',t.reg_open)}${row('बन्द हुने मिति',t.reg_close)}</div>`};
const info=t=>{const d=new Date(t.start);return`${pool(t)}${regBox(t)}<div class="inf"><span>📅 ${t.start?d.toLocaleDateString('en',{weekday:'short',month:'short',day:'numeric',year:'numeric'}):'Date to be announced'}</span>${t.start?`<span>⏰ ${d.toLocaleTimeString('en',{hour:'numeric',minute:'2-digit'})}</span>`:''}</div><div>${cd(t)}</div><div class="inf"><span class="${t.fee?'paid':'free'}">${t.fee?'ENTRY Rs '+t.fee:'FREE ENTRY'}</span><span>👥 ${t.players} of ${t.max} players joined</span></div>`};
document.head.insertAdjacentHTML('beforeend','<style>.tt{scrollbar-width:none}.pill{display:inline-block;font-size:12px;padding:2px 10px;border-radius:12px;border:1px solid #ffd45a;color:#ffd45a}.bio{margin:6px 0;font-size:13px;opacity:.85;max-height:2.8em;overflow:hidden}.inf{display:flex;flex-wrap:wrap;gap:6px;margin:6px 0;justify-content:flex-start}.inf span{font-size:13px;padding:4px 9px;border-radius:10px;background:#ffffff14}.inf .free{background:#12a85a;font-weight:700}.inf .paid{background:#c46a00;font-weight:700}.dd{width:100%;max-height:170px;overflow-y:auto;flex:none;background:#fff;border-radius:12px}.dd button{display:block;width:100%;text-align:left;padding:11px 14px;font:inherit;border:0;border-bottom:1px solid #ddd;background:#fff;color:#160a3a}#tn{background:#fff;color:#16161c;padding:0;gap:0;align-items:stretch}#tn header{display:flex;align-items:center;gap:14px;padding:14px;border-bottom:1px solid #e8e4dc;font-weight:700;font-size:20px}#tn header button{width:44px;height:44px;border-radius:50%;border:0;background:#f1eee7;font-size:22px;color:#222}#tn .nl{overflow-y:auto;flex:1}#tn .n{display:flex;gap:16px;margin:0 18px;padding:16px 0;border-bottom:1px solid #e8e4dc;text-align:left}#tn .n i{flex:none;width:48px;height:48px;border-radius:50%;background:#fde6ea;display:flex;align-items:center;justify-content:center;font-style:normal;font-size:22px}#tn .n p{margin:4px 0;font-size:14px;color:#55555f}#tn .n small{color:#77777f}</style>');
// countdown
function left(ts){let s=Math.floor((ts-Date.now())/1000);if(s<=0)return'Start time reached';const d=Math.floor(s/86400),h=Math.floor(s%86400/3600),m=Math.floor(s%3600/60);return'Starts in '+(d?d+'d ':'')+h+'h '+m+'m '+s%60+'s'}
function cd(t){if(t.status==='live')return'<b style="color:#33ff88">Live now</b>';if(t.status==='completed'||t.status==='cancelled'||t.status==='paused'||!t.start)return'';return`<b style="color:#ffd45a" data-cd="${+t.start}">${left(t.start)}</b>`}
setInterval(()=>document.querySelectorAll('[data-cd]').forEach(e=>e.textContent=left(+e.dataset.cd)),1000);
// notifications
document.getElementById('me').insertAdjacentHTML('afterend','<button id="bell" aria-label="Notifications">🔔<i></i></button>');
document.head.insertAdjacentHTML('beforeend','<style>#home>#bell{position:absolute;right:72px;top:13px;width:42px;height:42px;border-radius:50%;border:2px solid #0ef;background:#120a30;font-size:19px;box-shadow:0 0 14px #0ef;z-index:2}#bell i{position:absolute;right:1px;top:1px;width:11px;height:11px;border-radius:50%;background:#ff2d55;display:none}#bell.new i{display:block}</style>');
const bell=document.getElementById('bell');let notes=[];const seen=()=>+localStorage.getItem('hbseen')||0;
const kind=t=>/registration/i.test(t)?['✅',"Registration update"]:/ready/i.test(t)?['▶️','Your round is open']:/results/i.test(t)?['🏆','Results are out']:/coins/i.test(t)?['🪙','Wallet update']:/left|removed/i.test(t)?['🚪','Match left']:['📢','Announcement'];
document.getElementById('app').insertAdjacentHTML('beforeend','<div id="tn" class="scr"></div>');
function chime(){try{const c=new(window.AudioContext||webkitAudioContext)();[880,1318].forEach((f,i)=>{const o=c.createOscillator(),g=c.createGain(),n=c.currentTime+i*.14;o.frequency.value=f;g.gain.setValueAtTime(.2,n);g.gain.exponentialRampToValueAtTime(.001,n+.3);o.connect(g);g.connect(c.destination);o.start(n);o.stop(n+.31)});setTimeout(()=>c.close(),900)}catch(e){}}
async function poll(){if(!fbUser){notes=[];bell.classList.remove('new');return}try{notes=(await call('notes')).rows;const top=notes[0];bell.classList.toggle('new',!!top&&top.created>seen());
if(top&&top.created>Math.max(seen(),+localStorage.getItem('hbrang')||0)){localStorage.setItem('hbrang',top.created);chime();if(navigator.vibrate)navigator.vibrate(200);
if(window.Notification&&Notification.permission==='granted')(await navigator.serviceWorker.ready).showNotification('HB LUDO: '+kind(top.text)[1],{body:top.text,icon:'hb-ludo-app-icon-192.png',tag:'hb'+top.created})}}catch(e){}}
function page(){const s=document.getElementById('tn');s.innerHTML=`<header><button onclick="show('home')" aria-label="Back">←</button>Notifications</header><div class="nl">${!fbUser?'<p style="padding:20px">Log in to see notifications.</p>':notes.map(n=>{const k=kind(n.text);return`<div class="n"><i>${k[0]}</i><div><b>${k[1]}</b><p>${E(n.text)}</p><small>${when(n.created)}</small></div></div>`}).join('')||'<p style="padding:20px">No notifications yet.</p>'}</div>`}
bell.onclick=async()=>{if(window.Notification&&Notification.permission==='default')Notification.requestPermission();page();show('tn');await poll();page();try{localStorage.setItem('hbseen',notes[0]?notes[0].created:0)}catch(e){}bell.classList.remove('new')};
setTimeout(poll,4000);setInterval(()=>{if(!document.hidden)poll()},20000);
const oShow=window.show;window.show=id=>{oShow(id);if(id=='tour')open()};
const oProfile=window.profile;window.profile=()=>{oProfile();if(!fbUser)return;call('me').then(m=>{const g=document.getElementById('gl');if(g)g.insertAdjacentHTML('afterend',`<div>UID <b>${E(m.uid)}</b><br><small>Tournaments joined: ${m.regs.length}</small>${m.regs.map(r=>`<br><small>${E(r.name)}: ${E(r.status)}</small>`).join('')}</div>`)}).catch(()=>{})};
// QR / सिधा लिंक: ?register (वा ?register=ID) ले सिधै दर्ता खोल्छ
(async()=>{const q=new URLSearchParams(location.search);
if(q.has('register')){sessionStorage.setItem('hbreg',q.get('register')||'0');q.delete('register');history.replaceState(history.state,'',location.pathname+(q.toString()?'?'+q:''))}
const want=sessionStorage.getItem('hbreg');if(want===null)return;
const wait=ms=>new Promise(r=>setTimeout(r,ms)),logged=()=>typeof fbUser!=='undefined'&&!!fbUser;
const ready=()=>window.hbRegReady&&hbRegReady();
try{rows=(await call('list')).rows}catch(e){ready();return toast(e.message)}
const t=rows.find(x=>x.id==want)||rows.find(x=>x.status==='open')||rows.find(x=>!['completed','cancelled'].includes(x.status));
if(!t){sessionStorage.removeItem('hbreg');ready();return toast('No tournament available right now')}
window.show('tour');
await detail(t.id);ready();
// log in नभएको भए, log in भएपछि फेरि Register पेज खोल्ने
for(let i=0;i<180&&!logged();i++)await wait(1000);
if(!logged())return;
sessionStorage.removeItem('hbreg');
if(document.getElementById('tour').classList.contains('on')&&!document.getElementById('tr')){closeM();await detail(t.id)}
})();
})();
