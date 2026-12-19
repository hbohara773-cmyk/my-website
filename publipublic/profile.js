let fbUser=null,hbRestoring=false,hbT=0;
const load=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))??d}catch(e){return d}},save=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}if(k==='hbhist'&&typeof hbPush==='function')hbPush()};
const newName=()=>'HB'+Array.from({length:4},()=>'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[Math.random()*32|0]).join('');
let uname=load('hbuser','')||newName(),photo=load('hbown','')||load('hbphoto',''),pfPic='';save('hbuser',uname);
const myName=()=>uname,avatar=(p=photo)=>p?`<img class="av" src="${esc(p)}" style="object-fit:cover" referrerpolicy="no-referrer">`:`<span class="av">${esc(uname[0].toUpperCase())}</span>`;
function paint(){$('#av').innerHTML=photo||load('hbnamed',0)||fbUser?avatar():'<span class="av" style="font-size:12px">Log in</span>';}paint();
function glHtml(){return fbUser?`<div style="padding:11px;border-radius:14px;border:1px solid #33ff88;background:#33ff8818;color:#33ff88;font-weight:700;box-shadow:0 0 12px #33ff8855">✅ Logged in with Google<br><small style="color:#fff;font-weight:400;word-break:break-all">${esc(fbUser.email||'')}</small></div>`:'<button class="btn" onclick="google()">G&nbsp; Continue with Google</button>'}
function profile(){pfPic='';openM(`<div style="position:relative;width:max-content;margin:auto;cursor:pointer" onclick="$('#pf').click()"><div id="pv" style="display:flex">${avatar()}</div><span style="position:absolute;right:-4px;bottom:-4px;width:22px;height:22px;border-radius:50%;background:#0ef;box-shadow:0 0 8px #0ef;font-size:12px;display:flex;align-items:center;justify-content:center">📷</span></div><input id="pf" type="file" accept="image/*" style="display:none" onchange="pfPick(this)"><input id="un" maxlength="14" placeholder="Enter your name" value="${load('hbnamed',0)?esc(uname):''}" oninput="pfChk()"><div id="gl">${glHtml()}</div><b>Game history</b><div id="ht" style="display:flex;gap:4px"></div><div id="hv"></div><div style="display:flex;gap:8px"><button class="btn" style="flex:1" onclick="closeM()">Close</button><button id="sv" class="btn" style="flex:1;display:none" onclick="rename()">Save</button></div>`);histView('Offline');$('#app').classList.add('blur')}
function pfChk(){const v=$('#un').value.trim();$('#sv').style.display=pfPic||(v&&v!=uname)?'':'none'}
function pfPick(el){const f=el.files[0];if(!f)return;const i=new Image();i.onload=()=>{const c=document.createElement('canvas'),s=Math.min(i.width,i.height);c.width=c.height=128;c.getContext('2d').drawImage(i,(i.width-s)/2,(i.height-s)*0.2,s,s,0,0,128,128);pfPic=c.toDataURL('image/jpeg',.8);$('#pv').innerHTML=avatar(pfPic);pfChk();URL.revokeObjectURL(i.src)};i.src=URL.createObjectURL(f)}
function histView(t){const a=load('hbhist',[]).filter(g=>g.m==t),p=a.length,w=a.filter(g=>g.r=='Won').length,r=p?Math.round(w*100/p):0;
$('#ht').innerHTML=['Offline','Friends','Online','Tournament'].map(k=>`<button onclick="histView('${k}')" style="flex:1;padding:9px 2px;font:inherit;font-size:12px;border:1px solid #0ef6;border-radius:20px;transition:.3s;color:${k==t?'#06021a':'#fff'};background:${k==t?'linear-gradient(90deg,#0ef,#b6f)':'transparent'};box-shadow:${k==t?'0 0 14px #0ef':'none'}">${k}</button>`).join('');
const card=(n,v,c)=>`<div style="flex:1;padding:10px 4px;border-radius:14px;border:1px solid ${c};background:${c}18;box-shadow:0 0 12px ${c}88,inset 0 0 12px ${c}44"><div style="font-size:24px;font-weight:700;color:${c};text-shadow:0 0 10px ${c}">${v}</div><div style="font-size:12px">${n}</div></div>`;
const history=a.length?a.map(g=>`<div class="history-entry"><span>${new Date(g.d).toLocaleDateString('en')} · ${esc(g.r)}</span><small>${g.captures||0} captures · ${g.moves||0} moves · ${g.sixes||0} sixes</small></div>`).join(''):'<p>No games yet</p>';
$('#hv').innerHTML=`<style>@keyframes hin{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:none}}</style><div style="animation:hin .4s ease"><div style="width:110px;height:110px;margin:12px auto;border-radius:50%;background:conic-gradient(#0ef 0,#f0c ${r}%,#ffffff18 ${r}%);box-shadow:0 0 22px #0ef8;display:flex;align-items:center;justify-content:center"><div style="width:90px;height:90px;border-radius:50%;background:#120a33;display:flex;flex-direction:column;align-items:center;justify-content:center"><b style="font-size:26px;text-shadow:0 0 10px #0ef">${r}%</b><small>Win rate</small></div></div><div style="display:flex;gap:8px">${card('Played',p,'#00eeff')}${card('Won',w,'#33ff88')}${card('Lost',p-w,'#ff3377')}</div><div class="history-list">${history}</div></div>`}
function rename(){const v=$('#un').value.trim();if(v){uname=v;save('hbuser',uname);save('hbnamed',1)}if(pfPic){photo=pfPic;save('hbown',pfPic)}paint();closeM();hbPush()}
// paste your Firebase web config here to turn on Google sign-in
const FB={apiKey:"AIzaSyAUK7eKLg0D0qkoZ6LmGsJl5RVJeQjKIJw",authDomain:"harish-3117a.firebaseapp.com",projectId:"harish-3117a",appId:"1:882634083173:web:dc78cd48ea1f0e1f932f8c"};
const js=u=>new Promise((ok,no)=>{const e=document.createElement('script');e.src=u;e.onload=ok;e.onerror=no;document.head.appendChild(e)});
const fbReady=FB.apiKey?js('https://www.gstatic.com/firebasejs/10.12.0/firebase-app-compat.js').then(()=>js('https://www.gstatic.com/firebasejs/10.12.0/firebase-auth-compat.js')).then(()=>firebase.initializeApp(FB)):null;
function google(){if(!fbReady||!window.firebase)return toast('Google login needs Firebase setup');firebase.auth().signInWithPopup(new firebase.auth.GoogleAuthProvider()).then(r=>{save('hbphoto',r.user.photoURL||'');photo=load('hbown','')||r.user.photoURL||'';paint();closeM()}).catch(e=>toast(e.code||'Login failed'))}

// ---------- Google account sync: same Gmail = same name, photo and game history ----------
async function hbApi(path,body){
  const u=window.firebase&&firebase.apps&&firebase.apps.length&&firebase.auth().currentUser;
  if(!u)throw new Error('not logged in');
  const t=await u.getIdToken();
  const r=await fetch('/vortex/api'+path,{method:body?'POST':'GET',headers:{Authorization:'Bearer '+t,'content-type':'application/json'},body:body?JSON.stringify(body):undefined});
  const j=await r.json().catch(()=>({}));
  if(!r.ok)throw new Error(j.error||'Request failed');
  return j;
}
function hbPush(){
  if(!fbUser||hbRestoring)return;
  clearTimeout(hbT);
  hbT=setTimeout(()=>{hbApi('/profile',{name:load('hbnamed',0)?uname:'',photo:load('hbown',''),hist:load('hbhist',[]).slice(-300)}).catch(()=>{})},2500);
}
async function hbRestore(){
  hbRestoring=true;
  try{
    const s=await hbApi('/profile'),p=(s&&s.profile)||s||{};
    if(p.name&&!load('hbnamed',0)){uname=String(p.name).slice(0,14);save('hbuser',uname);save('hbnamed',1)}
    if(p.photo&&!load('hbown','')){save('hbown',p.photo);photo=p.photo}
    if(Array.isArray(p.hist)&&p.hist.length){
      const loc=load('hbhist',[]),seen=new Set(),all=[];
      [...p.hist,...loc].forEach(g=>{const k=JSON.stringify(g);if(!seen.has(k)){seen.add(k);all.push(g)}});
      all.sort((a,b)=>(a.d||0)-(b.d||0));
      save('hbhist',all.slice(-300));
    }
  }catch(e){}
  if(fbUser&&!load('hbnamed',0)){uname=(fbUser.displayName||uname).slice(0,14);save('hbuser',uname);save('hbnamed',1)}
  if(!photo&&fbUser&&fbUser.photoURL){save('hbphoto',fbUser.photoURL);photo=fbUser.photoURL}
  hbRestoring=false;
  paint();
  hbPush();
}
if(fbReady)fbReady.then(()=>firebase.auth().onAuthStateChanged(u=>{fbUser=u;const g=$('#gl');if(g)g.innerHTML=glHtml();paint();if(u)hbRestore()})).catch(()=>{});
