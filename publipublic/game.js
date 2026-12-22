// ---- engine (same rules as room.js) ----
const ORD=['1st','2nd','3rd','4th'],medal=r=>['🥇','🥈','🥉',''][r];
const rnd=()=>1+Math.floor(Math.random()*6),cur=g=>g.seats[g.turn],abs=(s,p)=>(ST[s]+p)%52;
const statsFor=(g,s)=>(g.stats||(g.stats=[0,1,2,3].map(()=>({moves:0,captures:0,sixes:0}))))[s];
const mv=(g,s)=>[0,1,2,3].filter(k=>{const p=g.t[s][k];return p<0?g.roll==6:p+g.roll<=56});
function next(g){if(g.winner!=null)return;do g.turn=(g.turn+1)%g.seats.length;while(g.fin.includes(cur(g)));g.rolled=false;g.sixes=0}
let speakingUntil={},warnKey='';
function threatDice(g,s,p){
if(p<0||p>50||SAFE.includes(abs(s,p)))return 0;
const ownAt=g.seats.reduce((n,o)=>n+(o==s?g.t[o].filter(v=>v>=0&&v<=50&&abs(o,v)==abs(s,p)).length:0),0);
if(ownAt>1)return 0;
const target=abs(s,p),dice=new Set();
for(const o of g.seats){
if(o==s||g.fin.includes(o))continue;
if(g.t[o].filter(v=>v>=0&&v<=50&&abs(o,v)==target).length>1)continue;
for(const v of g.t[o]){
if(v<0||v>50)continue;
const d=(target-abs(o,v)+52)%52;
if(d>=1&&d<=6&&v+d<=50)dice.add(d);
}}
return dice.size}
function pawnValue(p){
if(p<0)return 0;
if(p==56)return 1500;
return 100+p*6+Math.max(0,p-38)**2*1.7}
function seatValue(g,s){
let score=0;const groups=new Map();
for(const p of g.t[s]){
if(p<0)continue;
score+=pawnValue(p);
if(p<=50){
const a=abs(s,p),key=SAFE.includes(a)?'safe:'+a:'track:'+a;
groups.set(key,(groups.get(key)||0)+1);
score-=threatDice(g,s,p)/6*(pawnValue(p)*.75+90);
}}
for(const n of groups.values())if(n>1)score+=(n-1)*45;
return score}
function positionValue(g,s){
return seatValue(g,s)-g.seats.reduce((n,o)=>o==s?n:n+seatValue(g,o)*.4,0)}
function extraTurnValue(g,s,base){
if(cur(g)!=s||g.rolled||g.winner!=null)return 0;
let total=0;
for(let r=1;r<=6;r++){
const q=JSON.parse(JSON.stringify(g));q.roll=r;q.rolled=true;
const moves=mv(q,s);let best=0;
for(const k of moves){
const nextState=JSON.parse(JSON.stringify(q));move(nextState,k);
best=Math.max(best,positionValue(nextState,s)-base);
}
total+=best/6;
}
return total}
function pick(g){const s=cur(g),choices=[];
for(const k of mv(g,s)){
const q=JSON.parse(JSON.stringify(g)),before=positionValue(q,s);
const e=move(q,k);
let sc=positionValue(q,s)-before;
if(q.winner==s)sc+=100000;
if(e.cap&&e.cap.length)for(const c of e.cap)sc+=c[0]==s?-120:180;
if(!q.rolled&&cur(q)==s)sc+=260+extraTurnValue(q,s,positionValue(q,s))*.55;
choices.push([k,sc]);
}
if(!choices.length)return;
const best=Math.max(...choices.map(([,sc])=>sc));
const near=choices.filter(([,sc])=>sc>=best-4);
return near[Math.random()*near.length|0][0]}
function move(g,k){const s=cur(g),r=g.roll,p0=g.t[s][k],cap=[],stats=statsFor(g,s);stats.moves++;const at=(o,j)=>{const q=g.t[o][j];return q>=0&&q<=50?abs(o,q):-1};let lone=null;
if(p0>=0&&p0<=50&&!SAFE.includes(abs(s,p0))){const a=abs(s,p0),m=[0,1,2,3].filter(j=>j!=k&&at(s,j)==a);if(m.length==1&&g.seats.some(o=>o!=s&&[0,1,2,3].filter(j=>at(o,j)==a).length>=2))lone=m[0]}
const p=g.t[s][k]=p0<0?0:p0+r;
if(p<=50&&!SAFE.includes(abs(s,p)))for(const o of g.seats){if(o==s)continue;const js=[0,1,2,3].filter(j=>at(o,j)==abs(s,p));if(js.length==1)cap.push([o,js[0],g.t[o][js[0]]])}
if(lone!=null)cap.push([s,lone,g.t[s][lone]]);stats.captures+=cap.filter(c=>c[0]!=s).length;cap.forEach(([o,j])=>g.t[o][j]=-1);
const extra=r==6||p==56||cap.some(c=>c[0]!=s);
if(g.t[s].every(q=>q==56)){g.fin.push(s);if(g.fin.length>=g.seats.length-1){g.seats.forEach(o=>g.fin.includes(o)||g.fin.push(o));g.winner=g.fin[0]}else next(g)}
else if(extra){g.rolled=false;if(r!=6)g.sixes=0}else next(g);
return{e:'move',s,k,r,p0,cap}}
// Fair start: with no token out, after 5 turns without a 6 the next roll is a 6
function openRule(g,s,v){const home=g.t[s].some(p=>p<0)&&g.t[s].every(p=>p<0||p>=56);g.dry=g.dry||{};if(home&&v!=6&&(g.dry[s]||0)>=5)v=6;g.dry[s]=home&&v!=6?(g.dry[s]||0)+1:0;return v}
function roll(g){const s=cur(g),v=openRule(g,s,rnd()),ev=[{e:'roll',s,v}];if(v==6)statsFor(g,s).sixes++;g.roll=v;g.rolled=true;if(v==6)g.sixes++;const ms=mv(g,s);if(g.sixes==3||!ms.length)next(g);else if(new Set(ms.map(k=>g.t[s][k])).size==1)ev.push(move(g,ms[0]));return ev}
// ---------- turns & animation ----------
function push(m){Q.push(m);pump()}
async function pump(){if(busy)return;busy=true;
while(Q.length){const m=Q.shift(),g0=G,fast=!G||Q.length>2||document.hidden;
try{if(!fast)for(const e of m.ev){if(G!==g0)break;
if(e.e=='roll'){const d=dieEl(e.s);d.classList.remove('spin');void d.offsetWidth;d.classList.add('spin');die(e.v,e.s);snd('dice');await wait(420)}
if(e.e=='move'){const{s,k}=e,from=pos(s,k);
if(e.p0<0){snd('open');G.t[s][k]=0;glide(s,k,from,220);await wait(230)}else{G.t[s][k]=e.p0;for(let i=0;i<e.r&&G===g0;i++){const f=pos(s,k);G.t[s][k]++;glide(s,k,f,100,i&1?1:-1);FP.push([f[0],f[1],s,performance.now()]);snd('step');await wait(105)}const q=e.p0+e.r;if(q<=50&&[8,21,34,47].includes(abs(s,q))&&G===g0)snd('safe');if(q==56&&G===g0)snd('home')}
if(e.cap.length&&G===g0){snd('kill');let long=0;e.cap.forEach(([o,j,q])=>{const pts=[];for(let z=q;z>=0;z--)pts.push(posP(o,j,z));pts.push(posP(o,j,-1));G.t[o][j]=-1;const d=Math.min(1300,45*pts.length+250);long=Math.max(long,d);AN[o+'-'+j]={pts,from:pts[0],t0:performance.now(),d}});await wait(long+40)}}
}
}catch(err){console.error(err)}
const miss=m.ev.find(e=>e.e=='miss');if(miss)toast(m.g.names[miss.s]+' missed a turn ('+miss.count+'/4)');
const out=m.ev.find(e=>e.e=='out');if(out){snd('out');toast(m.g.names[out.s]+(out.why=='time'?' is out after 4 missed turns':' left'))}
if(G!==g0)continue;
const ended=m.g.winner!=null&&(!G||G.winner==null);
G=JSON.parse(JSON.stringify(m.g));G.miss=G.miss||[0,0,0,0];dlAt=G.deadline?performance.now()+Math.max(0,G.deadline-(Date.now()-serverOffset)):0;
if(mode=='on'&&G.winner==null)closeIfFinal();
die(G.roll,cur(G));if(ended)final()}
busy=false;sent=false;ui()}
const mine=()=>G&&(mode=='cpu'?hum.includes(cur(G)):cur(G)===mySeat);
function closeIfFinal(){if($('#mb').dataset.f){delete $('#mb').dataset.f;closeM()}}
let turnKey='';
function ui(){if(!G)return;const s=cur(G);if(!busy&&G.winner==null&&turnKey!==G.start+':'+s){turnKey=G.start+':'+s;if(mine())snd('turn')}$('#tl').style.color=C[s];for(let i=0;i<4;i++)$('#d'+i).style.opacity=i===s?1:.45;dieEl(s).style.borderColor=C[s];$('#dice').style.opacity=mine()&&!G.rolled?1:.65;
$('#tl').textContent=G.winner!=null?'Game over':(mode=='on'&&s===mySeat)?'Your turn':(mode=='on'?CN[s]:G.names[s])+"'s turn";
for(let i=0;i<4;i++){const e=$('#p'+i),on=i===s&&G.winner==null,rk=G.fin.indexOf(i),miss=G.miss[i]||0;
e.style.visibility=G.seats.includes(i)?'visible':'hidden';e.classList.toggle('on',on);e.classList.toggle('speaking',Date.now()<(speakingUntil[i]||0));
const own=mode=='on'?i===mySeat:mode=='cpu'&&hum.includes(i),label=mode=='on'&&own?'You':CN[i],dots=mode=='on'?'<span class="chance-dots" aria-label="'+(4-miss)+' chances remaining">'+('●'.repeat(4-miss)+'○'.repeat(miss))+'</span>':'';
e.querySelector('.meta').innerHTML='<span class="speaker-capsule"><span class="seat-name">'+label+(rk>=0?' '+medal(rk):'')+'</span><span class="voice-wave" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></span></span>'+dots+(on&&G.deadline?'<span id="sec"></span>':'')}
clearTimeout(botT);if(G.winner!=null||busy)return;
if(mode=='cpu'&&!mine())botT=setTimeout(()=>act(G.rolled?{a:'move',k:pick(G)}:{a:'roll'}),600)}
setInterval(()=>{
const e=$('#sec'),left=Math.max(0,Math.ceil((dlAt-performance.now())/1000));
if(e&&G&&G.deadline)e.textContent=(G.phase=='move'?'Move':'Roll')+' · '+left+'s';
if(G&&mode=='on'&&mine()&&G.deadline&&left==5){
const key=G.start+':'+cur(G)+':'+G.phase+':'+G.deadline;
if(warnKey!==key){warnKey=key;snd('timer')}
}
for(let i=0;i<4;i++)$('#p'+i).classList.toggle('speaking',Date.now()<(speakingUntil[i]||0));
if($('#modal').classList.contains('on')&&$('#mb').classList.contains('voice-panel'))updateVoicePanel();
},250);
function act(o){if(!G||busy||sent||G.winner!=null)return;
if(mode=='on'){if(ws&&ws.readyState==1){sent=true;setTimeout(()=>sent=false,2500);if(o.a=='roll'){const d=dieEl(cur(G));d.classList.remove('spin');void d.offsetWidth;d.classList.add('spin')}send({...o,seq:G.seq})}return}
const g=JSON.parse(JSON.stringify(G)),ev=o.a=='roll'?(g.rolled?[]:roll(g)):[move(g,o.k)];if(!ev.length)return;g.seq++;push({g,ev})}
function tapDice(p){if(!G||(p!==undefined&&p!==cur(G)))return;if(mine()&&!G.rolled)act({a:'roll'})}
cv.onclick=e=>{if(!mine()||!G.rolled||busy)return;const b=cv.getBoundingClientRect(),px=(e.clientX-b.left)/b.width*15,py=(e.clientY-b.top)/b.height*15,ms=mv(G,cur(G));
const near=ms.map(k=>{const[a,c]=pos(cur(G),k);return[Math.hypot(a-px,c-py),k]}).sort((a,b)=>a[0]-b[0])[0];if(near&&near[0]<1)act({a:'move',k:near[1]})};
function enter(){show('game');if(window.HBChat){HBChat.init({send:p=>send({a:'chat',...p}),myColor:()=>CN[mySeat]?CN[mySeat].toLowerCase():'red',anchors:{red:'#p0',green:'#p1',yellow:'#p2',blue:'#p3'}});HBChat.setVisible(mode=='on')}$('#game').classList.toggle('net',mode=='on');$('#mic').style.visibility=$('#fr').style.visibility=mode=='on'?'visible':'hidden';if(mode=='on')micIcon(false);
try{navigator.wakeLock&&navigator.wakeLock.request('screen').then(l=>wl=l).catch(()=>{})}catch(e){}}
function askLeave(){if(G&&G.winner!=null)return leave();openM('<h2>Leave the game?</h2><button class="btn" onclick="leave()">Leave</button><button class="btn" onclick="closeM()">Stay</button>')}
function leave(){send({a:'leave'});const w=ws;ws=null;if(w)setTimeout(()=>w.close(),100);code='';store('room',null);clearTimeout(retry);clearTimeout(botT);micOff();G=null;Q=[];players=[];closeM();show('home');window.HBChat&&HBChat.setVisible(false)}
function again(){send({a:'start'})}
function final(){snd('win');const me=mode=='cpu'?hum[0]:mySeat,position=G.fin.indexOf(me),place=position<0?'Out':['1st','2nd','3rd','4th'][position],st=(G.stats||[])[me]||{moves:0,captures:0,sixes:0},result=position===0?'Won':position<0?'Out':'Rank '+(position+1),historyType=mode=='cpu'?'Offline':gameType;
save('hbhist',[{d:Date.now(),m:historyType,r:result,moves:st.moves,captures:st.captures,sixes:st.sixes},...load('hbhist',[])].slice(0,500));
openM(`<h1>🏆</h1><p style="color:${C[me]};font-size:21px;font-weight:700">${place} · ${mode=='on'?CN[me]:esc(G.names[me])}</p><p>⏱ ${Math.round((Date.now()-G.start)/60000)} min</p><div style="max-height:30vh;overflow:auto">${[...G.fin,...G.seats.filter(o=>!G.fin.includes(o))].map((o,i)=>{const x=(G.stats||[])[o]||{moves:0,captures:0,sixes:0},pc=Math.round(G.t[o].reduce((a,q)=>a+Math.max(0,q),0)/224*100);return`<p style="margin:6px 0;color:${C[o]}"><b>${i+1}. ${mode=='on'?CN[o]:esc(G.names[o])}${mode=='on'&&o===me?' (You)':''} · ${pc}%</b><br><small style="color:#fff">Captures ${x.captures} · Moves ${x.moves} · Sixes ${x.sixes}</small></p>`}).join('')}</div><div class="result-stats"><b>Your game stats</b><span>Pieces captured: ${st.captures}</span><span>Moves made: ${st.moves}</span><span>Sixes rolled: ${st.sixes}</span></div>${mode=='on'&&host===myId?'<button class="btn" onclick="again()">Play again</button>':''}<button class="btn" onclick="leave()">Home</button>`);$('#mb').dataset.f=1}
