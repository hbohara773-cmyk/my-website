/* HB Ludo — core: constants, state, helpers, sound, rules engine */
const $=q=>document.querySelector(q),esc=s=>String(s).replace(/[<>&"']/g,c=>'&#'+c.charCodeAt(0)+';');
const C=['#ef3b3b','#2fb84a','#f7c815','#2b86e8'],D=['#8e1414','#0f6a22','#a07a00','#0d4a99'],CN=['Red','Green','Yellow','Blue'];
const T="1,6 2,6 3,6 4,6 5,6 6,5 6,4 6,3 6,2 6,1 6,0 7,0 8,0 8,1 8,2 8,3 8,4 8,5 9,6 10,6 11,6 12,6 13,6 14,6 14,7 14,8 13,8 12,8 11,8 10,8 9,8 8,9 8,10 8,11 8,12 8,13 8,14 7,14 6,14 6,13 6,12 6,11 6,10 6,9 5,8 4,8 3,8 2,8 1,8 0,8 0,7 0,6".split(' ').map(p=>p.split(',').map(Number));
const ST=[0,13,26,39],SAFE=[0,8,13,21,26,34,39,47],BO=[[0,0],[9,0],[9,9],[0,9]],HC=(s,k)=>[[1+k,7],[7,1+k],[13-k,7],[7,13-k]][s];
const F={1:[4],2:[0,8],3:[0,4,8],4:[0,2,6,8],5:[0,2,4,6,8],6:[0,2,3,5,6,8]};
const wait=ms=>new Promise(r=>setTimeout(r,ms));
const cv=$('#cv'),ctx=cv.getContext('2d');
let x=ctx;
const AN={},FP=[];
let G=null,mode,mySeat,code='',myId='',players=[],host='',ws=null,pid,Q=[],busy=false,sent=false,hum=[],dlAt=0,lastPong=0,K=1,retry,botT,wl;
function store(k,v){try{if(v===undefined)return sessionStorage.getItem(k);v===null?sessionStorage.removeItem(k):sessionStorage.setItem(k,v)}catch(e){}}
const load=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))??d}catch(e){return d}},save=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}};
const newName=()=>'HB'+Array.from({length:4},()=>'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[Math.random()*32|0]).join('');
let uname=load('hbuser','')||newName(),photo=load('hbphoto','');save('hbuser',uname);
const myName=()=>uname,avatar=()=>photo?`<img class="av" src="${esc(photo)}" referrerpolicy="no-referrer">`:`<span class="av">${esc(uname[0].toUpperCase())}</span>`;
/* sound */
let ac;function audio(){try{ac=ac||new(window.AudioContext||webkitAudioContext)();if(ac.state!='running')ac.resume()}catch(e){}return ac}
function snd(t){const a=audio();if(!a)return;({dice:[300,420,260],step:[640],kill:[300,150],win:[523,659,784,1047],turn:[1175,1568],open:[392,523,784],safe:[988,1319,1568],home:[784,988,1175,1568,2093],out:[200,120]})[t].forEach((f,i)=>{const o=a.createOscillator(),g=a.createGain(),n=a.currentTime+i*.09;o.type=t=='open'||t=='safe'||t=='home'?'sine':'triangle';o.frequency.value=f;g.gain.setValueAtTime(.2,n);g.gain.exponentialRampToValueAtTime(.001,n+.12);o.connect(g).connect(a.destination);o.start(n);o.stop(n+.13)})}
document.addEventListener('click',audio,true);
/* rules engine */
const rnd=()=>1+Math.floor(Math.random()*6),cur=g=>g.seats[g.turn],abs=(s,p)=>(ST[s]+p)%52;
const mv=(g,s)=>[0,1,2,3].filter(k=>{const p=g.t[s][k];return p<0?g.roll==6:p+g.roll<=56});
function next(g){if(g.winner!=null)return;do g.turn=(g.turn+1)%g.seats.length;while(g.fin.includes(cur(g)));g.rolled=false;g.sixes=0}
function pick(g){const s=cur(g);let best,bs=-1;for(const k of mv(g,s)){const p=g.t[s][k],np=p<0?0:p+g.roll;let sc=p/10+(p<0?60:0)+(np==56?80:0);if(np<=50){const a=abs(s,np);if(SAFE.includes(a))sc+=25;else if(g.seats.some(o=>o!=s&&g.t[o].some(q=>q>=0&&q<=50&&abs(o,q)==a)))sc+=100}if(sc>bs){bs=sc;best=k}}return best}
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
