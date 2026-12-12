// ---- engine (same rules as room.js) ----
const ORD=['1st','2nd','3rd','4th'],medal=r=>['🥇','🥈','🥉',''][r];
const rnd=()=>1+Math.floor(Math.random()*6),cur=g=>g.seats[g.turn],abs=(s,p)=>(ST[s]+p)%52;
const mv=(g,s)=>[0,1,2,3].filter(k=>{const p=g.t[s][k];return p<0?g.roll==6:p+g.roll<=56});
function next(g){if(g.winner!=null)return;do g.turn=(g.turn+1)%g.seats.length;while(g.fin.includes(cur(g)));g.rolled=false;g.sixes=0}
function pick(g){const s=cur(g);let best,bs=-Infinity;
for(const k of mv(g,s)){
  const q=JSON.parse(JSON.stringify(g)),p0=q.t[s][k],before=q.t[s].slice();
  const e=move(q,k),p=q.t[s][k];
  let sc=0;

  if(q.winner==s)sc+=10000;
  if(q.fin.includes(s))sc+=5000;

  sc+=p>=0?(p==56?700:p*3):-20;
  if(p0<0)sc+=220;
  if(p==56)sc+=900;
  if(p<=50&&SAFE.includes(abs(s,p)))sc+=130;

  const group=new Map();
  q.t[s].forEach(v=>{if(v>=0&&v<=50){const a=abs(s,v);group.set(a,(group.get(a)||0)+1)}});
  group.forEach((n,a)=>{if(n>=2)sc+=n==2?120:220});

  if(e.cap&&e.cap.length){
    for(const c of e.cap){if(c[0]!=s)sc+=350;else sc+=180}
  }
  if(!q.rolled&&q.turn==g.turn)sc+=260;
  if(q.roll==6&&!q.rolled)sc+=180;

  sc+=q.t[s].filter(v=>v==56).length*450;
  sc+=q.fin.includes(s)?300:0;

  for(const o of q.seats){
    if(o==s)continue;
    for(let j=0;j<4;j++){
      const v=q.t[o][j];
      if(v<0||v>50)continue;
      const a=abs(o,v);
      for(let d=1;d<=6;d++){
        if(v+d>50)continue;
        const target=abs(o,v+d);
        q.t[s].forEach(own=>{
          if(own>=0&&own<=50&&abs(s,own)==target&&!SAFE.includes(target)){
            sc-=d==g.roll?150:70;
          }
        });
      }
    }
  }

  const risk=before.map(v=>v).filter(v=>v>=0&&v<=50).filter(v=>!SAFE.includes(abs(s,v))).length;
  sc-=risk*8;
  if(sc>bs){bs=sc;best=k}
}
return best}
function move(g,k){const s=cur(g),r=g.roll,p0=g.t[s][k],cap=[];const at=(o,j)=>{const q=g.t[o][j];return q>=0&&q<=50?abs(o,q):-1};let lone=null;
if(p0>=0&&p0<=50&&!SAFE.includes(abs(s,p0))){const a=abs(s,p0),m=[0,1,2,3].filter(j=>j!=k&&at(s,j)==a);if(m.length==1&&g.seats.some(o=>o!=s&&[0,1,2,3].filter(j=>at(o,j)==a).length>=2))lone=m[0]}
const p=g.t[s][k]=p0<0?0:p0+r;
if(p<=50&&!SAFE.includes(abs(s,p)))for(const o of g.seats){if(o==s)continue;const js=[0,1,2,3].filter(j=>at(o,j)==abs(s,p));if(js.length==1)cap.push([o,js[0],g.t[o][js[0]]])}
if(lone!=null)cap.push([s,lone,g.t[s][lone]]);cap.forEach(([o,j])=>g.t[o][j]=-1);
const extra=r==6||p==56||cap.some(c=>c[0]!=s);
if(g.t[s].every(q=>q==56)){g.fin.push(s);if(g.fin.length>=g.seats.length-1){g.seats.forEach(o=>g.fin.includes(o)||g.fin.push(o));g.winner=g.fin[0]}else next(g)}
else if(extra){g.rolled=false;if(r!=6)g.sixes=0}else next(g);
return{e:'move',s,k,r,p0,cap}}
function roll(g){const s=cur(g),v=rnd(),ev=[{e:'roll',s,v}];g.roll=v;g.rolled=true;if(v==6)g.sixes++;const ms=mv(g,s);if(g.sixes==3||!ms.length)next(g);else if(new Set(ms.map(k=>g.t[s][k])).size==1)ev.push(move(g,ms[0]));return ev}
// ---------- turns & animation ----------
function push(m){Q.push(m);pump()}
async function pump(){if(busy)return;busy=true;
while(Q.length){const m=Q.shift(),g0=G,fast=!G||Q.length>2||document.hidden;
try{if(!fast)for(const e of m.ev){if(G!==g0)break;
if(e.e=='roll'){const d=dieEl(e.s);d.classList.remove('spin');void d.offsetWidth;d.classList.add('spin');die(e.v,e.s);snd('dice');await wait(650)}
if(e.e=='move'){const{s,k}=e,from=pos(s,k);
if(e.p0<0){snd('open');G.t[s][k]=0;glide(s,k,from,280);await wait(300)}else{G.t[s][k]=e.p0;for(let i=0;i<e.r&&G===g0;i++){const f=pos(s,k);G.t[s][k]++;glide(s,k,f,150,i&1?1:-1);FP.push([f[0],f[1],s,performance.now()]);snd('step');await wait(160)}const q=e.p0+e.r;if(q<=50&&[8,21,34,47].includes(abs(s,q))&&G===g0)snd('safe');if(q==56&&G===g0)snd('home')}
if(e.cap.length&&G===g0){snd('kill');let long=0;e.cap.forEach(([o,j,q])=>{const pts=[];for(let z=q;z>=0;z--)pts.push(posP(o,j,z));pts.push(posP(o,j,-1));G.t[o][j]=-1;const d=Math.min(1300,45*pts.length+250);long=Math.max(long,d);AN[o+'-'+j]={pts,from:pts[0],t0:performance.now(),d}});await wait(long+40)}}
if(e.e=='miss'){toast(G.names[e.s]+' missed a turn');await wait(300)}}
}catch(err){console.error(err)}
const out=m.ev.find(e=>e.e=='out');if(out){snd('out');toast(m.g.names[out.s]+(out.why=='time'?' is out (time up)':' left'))}
if(G!==g0)continue;
const ended=m.g.winner!=null&&(!G||G.winner==null);
G=JSON.parse(JSON.stringify(m.g));dlAt=G.dl?performance.now()+Math.min(10000,G.dl-m.now):0;
if(mode=='on'&&G.winner==null)closeIfFinal();
die(G.roll,cur(G));if(ended)final()}
busy=false;sent=false;ui()}
const mine=()=>G&&(mode=='cpu'?hum.includes(cur(G)):cur(G)===mySeat);
function closeIfFinal(){if($('#mb').dataset.f){delete $('#mb').dataset.f;closeM()}}
let turnKey='';
function ui(){if(!G)return;const s=cur(G);if(!busy&&G.winner==null&&turnKey!==G.start+':'+s){turnKey=G.start+':'+s;if(mine())snd('turn')}$('#tl').style.color=C[s];for(let i=0;i<4;i++)$('#d'+i).style.opacity=i===s?1:.45;dieEl(s).style.borderColor=C[s];$('#dice').style.opacity=mine()&&!G.rolled?1:.65;
$('#tl').textContent=G.winner!=null?'Game over':(mode=='on'&&s===mySeat)?'Your turn ('+CN[s]+')':G.names[s]+"'s turn ("+CN[s]+')';
for(let i=0;i<4;i++){const e=$('#p'+i),p=players.find(p=>p.seat===i),on=i===s&&G.winner==null,rk=G.fin.indexOf(i);
e.style.visibility=G.seats.includes(i)?'visible':'hidden';e.classList.toggle('on',on);
e.querySelector('.meta').innerHTML=CN[i]+(rk>=0?' '+medal(rk):'')+(mode=='on'?'<br>'+'●'.repeat(4-G.miss[i])+'○'.repeat(G.miss[i])+(p&&p.off?' 📴':''):'')+(on&&dlAt?'<br><span id="sec"></span>':'')}
clearTimeout(botT);if(G.winner!=null||busy)return;
if(mode=='cpu'&&!mine())botT=setTimeout(()=>act(G.rolled?{a:'move',k:pick(G)}:{a:'roll'}),600)}
setInterval(()=>{const e=$('#sec');if(e)e.textContent='⏱ '+Math.max(0,Math.ceil((dlAt-performance.now())/1000))+'s'},250);
function act(o){if(!G||busy||sent||G.winner!=null)return;
if(mode=='on'){if(ws&&ws.readyState==1){sent=true;setTimeout(()=>sent=false,2500);send({...o,seq:G.seq})}return}
const g=JSON.parse(JSON.stringify(G)),ev=o.a=='roll'?(g.rolled?[]:roll(g)):[move(g,o.k)];if(!ev.length)return;g.seq++;push({g,ev})}
function tapDice(p){if(!G||(p!==undefined&&p!==cur(G)))return;if(mine()&&!G.rolled)act({a:'roll'})}
cv.onclick=e=>{if(!mine()||!G.rolled||busy)return;const b=cv.getBoundingClientRect(),px=(e.clientX-b.left)/b.width*15,py=(e.clientY-b.top)/b.height*15,ms=mv(G,cur(G));
const near=ms.map(k=>{const[a,c]=pos(cur(G),k);return[Math.hypot(a-px,c-py),k]}).sort((a,b)=>a[0]-b[0])[0];if(near&&near[0]<1)act({a:'move',k:near[1]})};
function enter(){show('game');$('#game').classList.toggle('net',mode=='on');$('#mic').style.visibility=$('#fr').style.visibility=mode=='on'?'visible':'hidden';if(!history.state)history.pushState(1,'');
try{navigator.wakeLock&&navigator.wakeLock.request('screen').then(l=>wl=l).catch(()=>{})}catch(e){}}
onpopstate=()=>{if(G&&G.winner==null){history.pushState(1,'');askLeave()}else leave()};
function askLeave(){if(G&&G.winner!=null)return leave();openM('<h2>Leave the game?</h2><button class="btn" onclick="leave()">Leave</button><button class="btn" onclick="closeM()">Stay</button>')}
function leave(){send({a:'leave'});const w=ws;ws=null;if(w)setTimeout(()=>w.close(),100);code='';store('room',null);clearTimeout(retry);clearTimeout(botT);micOff();G=null;Q=[];players=[];closeM();show('home')}
function again(){send({a:'start'})}
function final(){snd('win');const me=mode=='on'?mySeat:hum[0],rk=G.fin.indexOf(me)+1;save('hbhist',[{d:Date.now(),m:mode=='on'?'Friends':'Offline',r:rk==1?'Won':rk?'Rank '+rk:'Left'},...load('hbhist',[])].slice(0,500));openM(`<h1>🏆</h1>${G.fin.map((s,i)=>`<p style="color:${C[s]};font-size:21px;font-weight:700">${medal(i)} ${ORD[i]} · ${esc(G.names[s])}</p>`).join('')}<p>⏱ ${Math.round((Date.now()-G.start)/60000)} min</p>${mode=='on'&&host===myId?'<button class="btn" onclick="again()">Play again</button>':''}<button class="btn" onclick="leave()">Home</button>`);$('#mb').dataset.f=1}
