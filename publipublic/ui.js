/* HB Ludo — ui: screens, modal, toast, profile, fit */
function toast(t){const e=$('#toast');e.textContent=t;e.classList.add('on');clearTimeout(e.t);e.t=setTimeout(()=>e.classList.remove('on'),2000)}
function show(id){document.querySelectorAll('.scr').forEach(e=>e.classList.toggle('on',e.id==id))}
function openM(h){$('#mb').innerHTML=h;$('#modal').classList.add('on')}
function closeM(){$('#app').classList.remove('blur');$('#modal').classList.remove('on')}
function paint(){$('#av').innerHTML=avatar()}
function profile(){const h=load('hbhist',[]);openM(`<div style="margin:auto">${avatar()}</div><input id="un" maxlength="14" value="${esc(uname)}"><button class="btn" onclick="rename()">Save name</button><button class="btn" onclick="google()">G&nbsp; Continue with Google</button><b>Game history</b><div style="max-height:180px;overflow:auto;font-size:14px;line-height:1.8">${h.map(g=>`<div>${new Date(g.d).toLocaleDateString('en')} · ${g.m} · ${esc(g.r)}</div>`).join('')||'No games yet'}</div><button class="btn" onclick="closeM()">Close</button>`);$('#app').classList.add('blur')}
function rename(){uname=$('#un').value.trim()||newName();save('hbuser',uname);paint();closeM()}
/* paste your Firebase web config here to turn on Google sign-in */
const FB={apiKey:"",authDomain:"",projectId:"",appId:""};
const js=u=>new Promise((ok,no)=>{const e=document.createElement('script');e.src=u;e.onload=ok;e.onerror=no;document.head.appendChild(e)});
const fbReady=FB.apiKey?js('https://www.gstatic.com/firebasejs/10.12.0/firebase-app-compat.js').then(()=>js('https://www.gstatic.com/firebasejs/10.12.0/firebase-auth-compat.js')).then(()=>firebase.initializeApp(FB)):null;
function google(){if(!fbReady||!window.firebase)return toast('Google login needs Firebase setup');firebase.auth().signInWithPopup(new firebase.auth.GoogleAuthProvider()).then(r=>{uname=(r.user.displayName||uname).slice(0,14);photo=r.user.photoURL||'';save('hbuser',uname);save('hbphoto',photo);paint();closeM()}).catch(()=>toast('Login failed'))}
function online(){openM('<h2>🌐 Online match</h2><p>Matching with online players needs a server update. Coming soon.</p><button class="btn" onclick="closeM()">OK</button>')}
/* fits every screen, including "desktop site" */
function fit(){const w=innerWidth,h=innerHeight;K=Math.min(w/400,h/660);const a=$('#app');a.style.height=h/K+'px';a.style.transform=`translateX(-50%) scale(${K})`;cv.width=cv.height=Math.round(Math.min(1140,380*K*(devicePixelRatio||1)))}
addEventListener('resize',fit);
