/* HB Ludo — tokens: movement animation, turn flow, input */
function posP(s,k,p){if(p<0){const b=BO[s];return[b[0]+[1.9,4.1][k%2],b[1]+[1.7,3.7][k>>1]]}
if(p<=50){const c=T[abs(s,p)];return[c[0]+.5,c[1]+.5]}if(p<56){const c=HC(s,p-51);return[c[0]+.5,c[1]+.5]}return[[6.6,7.5],[7.5,6.6],[8.4,7.5],[7.5,8.4]][s]}
const pos=(s,k)=>posP(s,k,G.t[s][k]);
function glide(s,k,to,d,pts){AN[s+'-'+k]={from:pos(s,k),to,t0:performance.now(),d,pts,dir:Math.random()<.5?-1:1}}
const mine=()=>mode!='on'||cur(G)===mySeat;
function closeIfFinal(){if(!G||G.winner==null||sent)return;sent=true;save('hbhist',[{d:Date.now(),m:mode=='on'?'Online':hum.length>1?'Local':'vs Bot',r:G.names[G.winner]+' won'},...load('hbhist',[])].slice(0,20));final()}
/* turn sound fires only when the turn actually changes, not on every roll */
const turnKey=()=>G?G.turn+':'+G.seats.join(','):'';
function ui(){if(!G)return;const s=cur(G),d=$('#tl');d.textContent=G.winner!=null?'Game over':mine()?'Your turn':G.names[s]+"'s turn";d.style.color=C[s];
$('#dice').style.color=C[s];$('#dice').innerHTML=die(G.rolled?G.roll:0);
const tk=turnKey();if(tk!==ui.last){ui.last=tk;if(G.winner==null&&!busy)snd('turn')}
$('#info').innerHTML=G.seats.map(i=>`<span style="color:${C[i]}">${esc(G.names[i])}: ${G.t[i].filter(p=>p==56).length}/4</span>`).join('');
if(G.winner!=null)closeIfFinal()}
async function pump(){while(G&&Q.length&&!busy){const ev=Q.shift();busy=true;for(const e of ev)await play(e);busy=false}ui()}
async function play(e){if(!G)return;
if(e.e=='roll'){snd('dice');$('#dice').classList.add('spin');await wait(320);$('#dice').classList.remove('spin');ui();await wait(120);return}
const{s,k,r,p0}=e,p=p0<0?r:p0+r;let c0=p0;
if(p0<0){glide(s,k,posP(s,k,0),300);snd('open');await wait(320);c0=0}
for(let q=c0+1;q<=p;q++){glide(s,k,posP(s,k,q),150);snd('step');await wait(160)}
for(const[o,j,q0]of e.cap){if(q0<0)continue;const pts=[];for(let z=q0;z>=0;z--)pts.push(posP(o,j,z));pts.push(posP(o,j,-1));glide(o,j,posP(o,j,-1),Math.min(900,60*pts.length+200),pts);FP.push([posP(o,j,q0)[0],posP(o,j,q0)[1],o,performance.now()])}
if(e.cap.length){snd('kill');await wait(400)}
if(p==56){snd('home');await wait(300)}
ui()}
function act(a){if(!G||G.winner!=null)return;
if(mode=='on'){if(!mine())return;send({t:'act',a});return}
if(!mine())return;
if(a=='roll'){if(G.rolled)return;Q.push(roll(G))}
else{const ms=mv(G,cur(G));if(!G.rolled||!ms.includes(a))return;Q.push([move(G,a)])}
pump()}
function tapDice(){if(!G||busy||G.winner!=null||!mine()||G.rolled)return;act('roll')}
cv.onclick=e=>{if(!G||busy||!G.rolled||!mine())return;const b=cv.getBoundingClientRect(),px=(e.clientX-b.left)/b.width*15,py=(e.clientY-b.top)/b.height*15,ms=mv(G,cur(G));
let k=ms.find(k=>{const[a,c]=pos(cur(G),k);return Math.hypot(a-px,c-py)<.8});
if(k===undefined&&new Set(ms.map(k=>G.t[cur(G)][k])).size==1)k=ms[0];
if(k!==undefined)act(k)};
