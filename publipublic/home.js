const $=q=>document.querySelector(q),esc=s=>String(s).replace(/[<>&"']/g,c=>'&#'+c.charCodeAt(0)+';');
const C=['#ef3b3b','#2fb84a','#f7c815','#2b86e8'],D=['#8e1414','#0f6a22','#a07a00','#0d4a99'],CN=['Red','Green','Yellow','Blue'];
const T="1,6 2,6 3,6 4,6 5,6 6,5 6,4 6,3 6,2 6,1 6,0 7,0 8,0 8,1 8,2 8,3 8,4 8,5 9,6 10,6 11,6 12,6 13,6 14,6 14,7 14,8 13,8 12,8 11,8 10,8 9,8 8,9 8,10 8,11 8,12 8,13 8,14 7,14 6,14 6,13 6,12 6,11 6,10 6,9 5,8 4,8 3,8 2,8 1,8 0,8 0,7 0,6".split(' ').map(p=>p.split(',').map(Number));
const ST=[0,13,26,39],SAFE=[0,8,13,21,26,34,39,47],BO=[[0,0],[9,0],[9,9],[0,9]],HC=(s,k)=>[[1+k,7],[7,1+k],[13-k,7],[7,13-k]][s];
const F={1:[4],2:[0,8],3:[0,4,8],4:[0,2,6,8],5:[0,2,4,6,8],6:[0,2,3,5,6,8]};
const wait=ms=>new Promise(r=>setTimeout(r,ms)),cv=$('#cv'),ctx=cv.getContext('2d');
let x=ctx;
let G=null,mode,gameType='Offline',mySeat,code='',myId='',players=[],host='',ws=null,pid,Q=[],busy=false,sent=false,hum=[],dlAt=0,serverOffset=0,lastPong=0,K=1,retry,botT,wl;
function store(k,v){try{if(v===undefined)return sessionStorage.getItem(k);v===null?sessionStorage.removeItem(k):sessionStorage.setItem(k,v)}catch(e){}}
function toast(t){const e=$('#toast');e.textContent=t;e.classList.add('on');clearTimeout(e.t);e.t=setTimeout(()=>e.classList.remove('on'),2000)}
function show(id){document.querySelectorAll('.scr').forEach(e=>e.classList.toggle('on',e.id==id))}
function openM(h){$('#mb').classList.remove('voice-panel');$('#mb').innerHTML=h;$('#modal').classList.add('on')}
function closeM(){$('#app').classList.remove('blur');$('#modal').classList.remove('on');$('#mb').classList.remove('voice-panel')}
// fits every screen, including "desktop site"
let fw=0,fh=0;
function fit(){const w=document.documentElement.clientWidth||innerWidth,h=innerHeight;
if(w!==fw){fw=w;fh=h}else fh=Math.max(fh,h);
const k=Math.min(w/400,fh/660),a=$('#app');a.style.height=h/k+'px';a.style.transform=`scale(${k})`;
if(Math.abs(k-K)>.001){K=k;cv.width=cv.height=Math.round(Math.min(1140,380*K*(devicePixelRatio||1)))}}
let ft;addEventListener('resize',()=>{clearTimeout(ft);ft=setTimeout(fit,120)});K=0;fit();
// ---------- offline ----------
function offline(){openM(`<h2>Offline</h2><p>How many people?</p><div class="row">${[1,2,3,4].map(n=>`<button class="btn" style="flex:1" onclick="botPick(${n})">${n}</button>`).join('')}</div>`)}
function botPick(h){openM(`<p>How many bots?</p><div class="row">${[0,1,2,3].filter(b=>h+b>1&&h+b<5).map(b=>`<button class="btn" style="flex:1" onclick="startOff(${h},${b})">${b}</button>`).join('')}</div>`)}
function startOff(h,b){closeM();mode='cpu';gameType='Offline';players=[];const seats={2:[0,2],3:[0,1,2],4:[0,1,2,3]}[h+b],names=[];hum=seats.slice(0,h);
seats.forEach((s,i)=>names[s]=i>=h?'Bot '+CN[s]:(i==0&&myName())||'Player '+(i+1));
seats.forEach(s=>names[s]=CN[s]);
G={seats:[...seats],names,t:[0,1,2,3].map(()=>[-1,-1,-1,-1]),turn:0,roll:6,rolled:false,sixes:0,winner:null,fin:[],miss:[0,0,0,0],stats:[0,1,2,3].map(()=>({moves:0,captures:0,sixes:0})),start:Date.now(),seq:0};
dlAt=0;enter();seats.forEach(i=>die(6,i));ui()}
