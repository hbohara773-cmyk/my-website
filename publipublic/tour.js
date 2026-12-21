(function(){
const S=document.getElementById('tour'),E=v=>esc(v==null?'':v),TABS=['All','Live','Upcoming','Registration Open','Completed'];
let rows=[],me=null,tab='All',ac;
const beep=()=>{try{ac=ac||new AudioContext();const o=ac.createOscillator(),g=ac.createGain();o.frequency.setValueAtTime(520,ac.currentTime);o.frequency.exponentialRampToValueAtTime(880,ac.currentTime+.08);g.gain.setValueAtTime(.12,ac.currentTime);g.gain.exponentialRampToValueAtTime(.001,ac.currentTime+.12);o.connect(g);g.connect(ac.destination);o.start();o.stop(ac.currentTime+.13)}catch(e){}};
document.head.insertAdjacentHTML('beforeend','<style>.tt{display:flex;gap:6px;overflow-x:auto;width:100%;flex:none}.tt button,.tk{font:inherit;color:#fff;border:1px solid #ffd45a66;background:#1b0f3d}.tt button{padding:9px 14px;border-radius:20px;white-space:nowrap}.tt button.on{background:#ffd45a;color:#1b0f3d}.tk{width:100%;text-align:left;padding:14px 16px;border-radius:6px 22px;border-left:6px solid #ffd45a;transition:transform .12s}.tk:active{transform:scale(.97)}.tk b{display:block;font-size:19px}.tl{width:100%;overflow-y:auto;display:flex;flex-direction:column;gap:10px}</style>');
const label=s=>s=='open'?'Registration Open':s[0].toUpperCase()+s.slice(1);
const when=t=>t?new Date(t).toLocaleString('en',{dateStyle:'medium',timeStyle:'short'}):'Date to be announced';
async function call(path,body){const u=window.firebase&&firebase.apps.length&&firebase.auth().currentUser,h={'content-type':'application/json'};if(u)h.Authorization='Bearer '+await u.getIdToken();
const r=await fetch('/tour/api/'+path,{method:body?'POST':'GET',headers:h,body:body&&JSON.stringify(body)}),j=await r.json().catch(()=>({}));if(!r.ok)throw new Error(j.error||'Request failed');return j}
function draw(){const list=rows.filter(t=>tab=='All'||label(t.status)==tab);
S.innerHTML=`<div class="row"><button class="ib" onclick="show('home')">←</button><h2>Tournament</h2></div><div class="tt">${TABS.map(n=>`<button class="${n==tab?'on':''}" data-tab="${n}">${n}</button>`).join('')}</div><div class="tl">${list.map(t=>`<button class="tk" data-id="${t.id}"><b>${E(t.name)}</b>${label(t.status)}<br><small>${when(t.start)}<br>${cd(t)}<br>${t.fee?'Entry Rs '+t.fee:'Free entry'}, ${t.players}/${t.max} players</small></button>`).join('')||'<div class="card">No tournament available right now.</div>'}</div>`}
async function open(){draw();try{rows=(await call('list')).rows;draw()}catch(e){toast(e.message)}}
async function detail(id){const t=rows.find(x=>x.id==id);me=null;if(fbUser)try{me=await call('me')}catch(e){toast(e.message)}
const mine=me&&me.regs.find(r=>r.tid==id);
let ms=[];try{ms=(await call('matches?id='+id)).rows}catch(e){}
const my=me&&ms.find(m=>!m.done&&m.players.some(p=>p.uid===me.uid));
openM(`<h2>${E(t.name)}</h2>${cd(t)}${my&&t.status=='live'?`<button class="btn" onclick="tourPlay('${my.code}')">Play my match</button>`:''}${ms.map(m=>`<small>Round ${m.round}${m.done?' result':''}: ${m.players.map((p,i)=>(m.done?i+1+'. ':'')+E(p.name)).join(', ')}</small>`).join('')}<p style="white-space:pre-wrap;max-height:30vh;overflow:auto">${E(t.notice)}\n\nPrize: ${E(t.prize||'To be announced')}\n\nRules:\n${E(t.rules||'To be announced')}</p>${mine?`<b>Your registration: ${E(mine.status)}</b>`:t.status=='open'?`<button class="btn" data-join="${id}">Register</button>`:''}<button class="btn" onclick="closeM()">Close</button>`)}
function join(id){if(!fbUser){openM('<p>Log in first to register.</p><button class="btn" onclick="google()">G&nbsp; Continue with Google</button><button class="btn" onclick="closeM()">Cancel</button>');return}
const t=rows.find(x=>x.id==id);if(!me){toast('Please try again');return}
openM(`<h2>Register</h2><p style="word-break:break-all">${E(me.name)}<br>UID ${E(me.uid)}<br>${E(me.email)}</p>${t.need_mobile?'<input id="tm" inputmode="tel" placeholder="Mobile number">':''}${t.need_district?['Province','District','Palika'].map((n,i)=>`<input id="a${i}" list="l${i}" placeholder="Search ${n}" autocomplete="off"><datalist id="l${i}"></datalist>`).join('')+'<input id="tw" inputmode="numeric" pattern="[0-9]*" maxlength="2" placeholder="Ward number">':''}<input id="ta" type="number" placeholder="Age"><input id="tg" placeholder="Guardian name (under 18: confirms permission)"><label><input id="tr" type="checkbox" style="width:auto"> I accept the rules</label><button class="btn" data-send="${id}">Submit</button><button class="btn" onclick="closeM()">Cancel</button>`);if(t.need_district)address()}
async function send(id){const v=i=>(document.getElementById(i)||{}).value;let district;
if(document.getElementById('a2')){const p=places.find(x=>x.label===v('a2')),w=+v('tw');if(!p||p.district!==v('a1')||p.province!==v('a0'))return toast('Select province, district and palika from the list');if(!p.wards.includes(w))return toast('Enter a ward from 1 to '+p.wards.length);district=p.name+'-'+w+', '+p.district+', '+p.province}
try{await call('register',{tid:+id,mobile:v('tm'),district,age:v('ta'),guardian:v('tg'),accept:document.getElementById('tr').checked});closeM();await open();const t=rows.find(x=>x.id==id);openM(`<h2>Registration successful</h2><p>${E(t.name)}</p>${cd(t)}<button class="btn" onclick="closeM()">OK</button>`);poll()}catch(e){toast(e.message)}}
document.addEventListener('click',e=>{const b=e.target.closest('[data-tab],[data-id],[data-join],[data-send]');if(!b)return;beep();const d=b.dataset;if(d.tab){tab=d.tab;draw()}else if(d.id)detail(d.id);else if(d.join)join(d.join);else send(d.send)});
let places=[];
async function address(){try{if(!places.length){const d=await(await fetch('https://cdn.jsdelivr.net/gh/anilkumarthakur60/nepal-administrative-divisions-json@main/data/nepal-locations.min.json')).json();
d.forEach(p=>p.districts.forEach(q=>q.municipalities.forEach(m=>places.push({province:p.name,district:q.name,name:m.name,label:m.name+' ('+q.name+')',wards:m.wards}))))}}catch(e){return toast('Could not load the address list. Try again.')}
const a=[0,1,2].map(i=>document.getElementById('a'+i));if(!a[0])return;
const fill=(i,l)=>document.getElementById('l'+i).innerHTML=[...new Set(l)].map(x=>`<option value="${E(x)}">`).join('');
const upd=()=>{const pv=places.some(x=>x.province===a[0].value)?a[0].value:'',ds=places.some(x=>x.district===a[1].value)?a[1].value:'';fill(0,places.map(x=>x.province));fill(1,places.filter(x=>!pv||x.province===pv).map(x=>x.district));fill(2,places.filter(x=>(!pv||x.province===pv)&&(!ds||x.district===ds)).map(x=>x.label))};
a[0].oninput=()=>{a[1].value=a[2].value='';upd()};
a[1].oninput=()=>{const p=places.find(x=>x.district===a[1].value);if(p)a[0].value=p.province;a[2].value='';upd()};
a[2].oninput=()=>{const p=places.find(x=>x.label===a[2].value);if(p){a[0].value=p.province;a[1].value=p.district;upd()}};upd()}
// countdown
function left(ts){let s=Math.floor((ts-Date.now())/1000);if(s<=0)return'Start time reached';const d=Math.floor(s/86400),h=Math.floor(s%86400/3600),m=Math.floor(s%3600/60);return'Starts in '+(d?d+'d ':'')+h+'h '+m+'m '+s%60+'s'}
function cd(t){if(t.status==='live')return'<b style="color:#33ff88">Live now</b>';if(t.status==='completed'||t.status==='cancelled'||t.status==='paused'||!t.start)return'';return`<b style="color:#ffd45a" data-cd="${+t.start}">${left(t.start)}</b>`}
setInterval(()=>document.querySelectorAll('[data-cd]').forEach(e=>e.textContent=left(+e.dataset.cd)),1000);
// notifications
document.getElementById('me').insertAdjacentHTML('afterend','<button id="bell" aria-label="Notifications">🔔<i></i></button>');
document.head.insertAdjacentHTML('beforeend','<style>#home>#bell{position:absolute;right:72px;top:13px;width:42px;height:42px;border-radius:50%;border:2px solid #0ef;background:#120a30;font-size:19px;box-shadow:0 0 14px #0ef;z-index:2}#bell i{position:absolute;right:1px;top:1px;width:11px;height:11px;border-radius:50%;background:#ff2d55;display:none}#bell.new i{display:block}</style>');
const bell=document.getElementById('bell');let notes=[];const seen=()=>+localStorage.getItem('hbseen')||0;
async function poll(){if(!fbUser){notes=[];bell.classList.remove('new');return}try{notes=(await call('notes')).rows;bell.classList.toggle('new',!!notes[0]&&notes[0].created>seen())}catch(e){}}
bell.onclick=async()=>{beep();await poll();try{localStorage.setItem('hbseen',notes[0]?notes[0].created:0)}catch(e){}bell.classList.remove('new');
openM(`<h2>Notifications</h2><div style="max-height:50vh;overflow:auto">${!fbUser?'<p>Log in to see notifications.</p>':notes.map(n=>`<p>${E(n.text)}<br><small>${when(n.created)}</small></p>`).join('')||'<p>No notifications yet.</p>'}</div><button class="btn" onclick="closeM()">Close</button>`)};
setTimeout(poll,4000);setInterval(()=>{if(!document.hidden)poll()},60000);
const oShow=window.show;window.show=id=>{oShow(id);if(id=='tour')open()};
const oProfile=window.profile;window.profile=()=>{oProfile();if(!fbUser)return;call('me').then(m=>{const g=document.getElementById('gl');if(g)g.insertAdjacentHTML('afterend',`<div>UID <b>${E(m.uid)}</b><br><small>Tournaments joined: ${m.regs.length}</small>${m.regs.map(r=>`<br><small>${E(r.name)}: ${E(r.status)}</small>`).join('')}</div>`)}).catch(()=>{})};
})();
