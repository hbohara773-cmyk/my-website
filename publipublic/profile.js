const load=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))??d}catch(e){return d}},save=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}};
const newName=()=>'HB'+Array.from({length:4},()=>'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[Math.random()*32|0]).join('');
let uname=load('hbuser','')||newName(),photo=load('hbphoto','');save('hbuser',uname);
const myName=()=>uname,avatar=()=>photo?`<img class="av" src="${esc(photo)}" referrerpolicy="no-referrer">`:`<span class="av">${esc(uname[0].toUpperCase())}</span>`;
function paint(){$('#av').innerHTML=avatar();}paint();
function profile(){const h=load('hbhist',[]);openM(`<div style="margin:auto">${avatar()}</div><input id="un" maxlength="14" value="${esc(uname)}"><button class="btn" onclick="rename()">Save name</button><button class="btn" onclick="google()">G&nbsp; Continue with Google</button><b>Game history</b><div style="max-height:180px;overflow:auto;font-size:14px;line-height:1.8">${h.map(g=>`<div>${new Date(g.d).toLocaleDateString('en')} · ${g.m} · ${esc(g.r)}</div>`).join('')||'No games yet'}</div><button class="btn" onclick="closeM()">Close</button>`);$('#app').classList.add('blur')}
function rename(){uname=$('#un').value.trim()||newName();save('hbuser',uname);paint();closeM()}
// paste your Firebase web config here to turn on Google sign-in
const FB={apiKey:"",authDomain:"",projectId:"",appId:""};
const js=u=>new Promise((ok,no)=>{const e=document.createElement('script');e.src=u;e.onload=ok;e.onerror=no;document.head.appendChild(e)});
const fbReady=FB.apiKey?js('https://www.gstatic.com/firebasejs/10.12.0/firebase-app-compat.js').then(()=>js('https://www.gstatic.com/firebasejs/10.12.0/firebase-auth-compat.js')).then(()=>firebase.initializeApp(FB)):null;
function google(){if(!fbReady||!window.firebase)return toast('Google login needs Firebase setup');firebase.auth().signInWithPopup(new firebase.auth.GoogleAuthProvider()).then(r=>{uname=(r.user.displayName||uname).slice(0,14);photo=r.user.photoURL||'';save('hbuser',uname);save('hbphoto',photo);paint();closeM()}).catch(()=>toast('Login failed'))}
