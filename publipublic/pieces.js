const AN={};
function posP(s,k,p){if(p<0){const b=BO[s];return[b[0]+[1.9,4.1][k%2],b[1]+[1.7,3.7][k>>1]]}if(p<=50){const c=T[abs(s,p)];return[c[0]+.5,c[1]+.5]}if(p<56){const c=HC(s,p-51);return[c[0]+.5,c[1]+.5]}return[[6.6,7.5],[7.5,6.6],[8.4,7.5],[7.5,8.4]][s]}
const pos=(s,k)=>posP(s,k,G.t[s][k]);
function stackSlot(n,j){
if(n<2)return[0,0,1];
const cols=Math.ceil(Math.sqrt(n)),rows=Math.ceil(n/cols),gap=.84/cols;
const scale=n<5?.48:n<10?.34:.26,gapY=.84/rows;
return[(j%cols-(cols-1)/2)*gap,(Math.floor(j/cols)-(rows-1)/2)*gapY,scale]
}
const FP=[];
function glide(s,k,from,d,dir=1){AN[s+'-'+k]={dir,from,t0:performance.now(),d}}
const dieEl=s=>mode=='cpu'?$('#d'+s):$('#dice');
function die(v,s){const d=dieEl(s);d.style.borderColor=d.style.color=C[s];d.innerHTML=[...Array(9)].map((_,i)=>`<i class="${F[v].includes(i)?'p':''}"></i>`).join('')}
// ---------- drawing ----------
function pawn(cx,cy,r,s,hl,t){x.save();x.translate(cx,cy);
if(hl){const p=.5+.5*Math.sin(t/140);x.save();x.shadowColor=hl;x.shadowBlur=r*(.5+1.3*p);x.strokeStyle=hl;x.lineWidth=r*(.14+.1*p);x.globalAlpha=.45+.55*p;x.beginPath();x.arc(0,r*.1,r*(1+.14*p),0,7);x.stroke();x.restore()}
x.fillStyle='rgba(0,0,0,.3)';x.beginPath();x.ellipse(0,r*.72,r*.72,r*.26,0,0,7);x.fill();
const g=x.createRadialGradient(-r*.3,-r*.5,r*.05,0,0,r*1.2);g.addColorStop(0,'#fff');g.addColorStop(.3,C[s]);g.addColorStop(1,D[s]);x.fillStyle=g;x.strokeStyle=D[s];x.lineWidth=r*.07;
x.beginPath();x.moveTo(-r*.68,r*.7);x.quadraticCurveTo(-r*.6,r*.2,-r*.2,-r*.15);x.lineTo(r*.2,-r*.15);x.quadraticCurveTo(r*.6,r*.2,r*.68,r*.7);x.quadraticCurveTo(0,r*.92,-r*.68,r*.7);x.fill();x.stroke();
x.beginPath();x.arc(0,-r*.45,r*.36,0,7);x.fill();x.stroke();x.restore()}
function homeName(i){
if(i===(mode=='cpu'?hum[0]:mySeat))return'You';
let n=mode=='cpu'?(hum.includes(i)?'Player '+(hum.indexOf(i)+1):'Bot'):G.names[i]||(players.find(p=>p.seat===i)||{}).name||'Player';
const a=Array.from(String(n));return a.length>12?a.slice(0,11).join('')+'…':n}
function draw(t){requestAnimationFrame(draw);if(!G)return;const W=cv.width,s=W/15;if(base.width!==W)board(W);x.drawImage(base,0,0);
x.textBaseline='middle';x.textAlign='center';
for(const i of G.seats){const[bx,by]=BO[i],rk=G.fin.indexOf(i);
if(cur(G)==i&&G.winner==null){x.strokeStyle='#fff';x.lineWidth=s*(.12+.06*Math.sin(t/200));x.strokeRect((bx+.12)*s,(by+.12)*s,5.76*s,5.76*s)}
x.fillStyle='#140a3a';x.font=`700 ${s*.5}px Fredoka,sans-serif`;x.fillText(homeName(i)+(rk>=0?' '+medal(rk):''),(bx+3)*s,(by+4.78)*s,4*s)}
const L=[],grp={};G.seats.forEach(i=>[0,1,2,3].forEach(k=>{const[a,b]=pos(i,k),key=G.t[i][k]<0?i+'b'+k:a+','+b;(grp[key]=grp[key]||[]).push(L.length);L.push({i,k,a,b,key})}));
const ms=G.rolled&&mine()&&!busy?mv(G,cur(G)):[];
while(FP.length&&t-FP[0][3]>650)FP.shift();
for(const[fa,fb,fs,ft]of FP){x.globalAlpha=.5*Math.max(0,1-(t-ft)/650);x.fillStyle=D[fs];for(const d of[-1,1]){x.beginPath();x.ellipse((fa+d*.13)*s,(fb+.22+d*.07)*s,s*.09,s*.14,0,0,7);x.fill()}}x.globalAlpha=1;
const order=[...L.keys()].sort((p,q)=>!!AN[L[p].i+'-'+L[p].k]-!!AN[L[q].i+'-'+L[q].k]);
order.forEach(n=>{const o=L[n],g=grp[o.key],c=g.length,j=g.indexOf(n),id=o.i+'-'+o.k;let an=AN[id],a=o.a,b=o.b;
if(an&&t-an.t0>=an.d){delete AN[id];an=0}
const[ox,oy,scale]=an?[0,0,1]:stackSlot(c,j),r=s*.46*scale;
let h=0;if(an){for(const[lag,al]of[[70,.12],[35,.26]]){const[pa,pb,ph]=along(an,t-lag,o.a,o.b);x.globalAlpha=al;pawn(pa*s,(pb-ph)*s-s*.05,r*.92,o.i,0,t)}x.globalAlpha=1;
[a,b,h]=along(an,t,o.a,o.b);const k=1-Math.min(.5,h*1.8);x.save();x.shadowColor=an.pts?'#000':C[o.i];x.shadowBlur=s*.6;x.fillStyle='rgba(0,0,0,'+.6*k+')';x.beginPath();x.ellipse(a*s+h*s*.5,b*s+s*.3,r*k*1.1,r*.4*k,0,0,7);x.fill();x.restore()}
const p=G.t[o.i][o.k],glow=!an&&mine()&&!busy&&G.winner==null&&o.i==cur(G)&&G.rolled&&ms.includes(o.k);
// white glow on coloured squares, deep colour on white ones
const px=a*s+ox*s,py=(b-h)*s+oy*s-s*.05;x.save();
if(an&&!an.pts){const u=Math.max(0,Math.min(1,(t-an.t0)/an.d)),w=Math.sin(u*Math.PI),sq=u>.8?(1-u)*5:u<.2?u*5:1;x.translate(px,py+r*.8);x.rotate(an.dir*w*.24);x.scale(1+(1-sq)*.14,1-(1-sq)*.16);x.translate(-px,-py-r*.8)}
pawn(px,py,r,o.i,glow?(p>50||p==0?'#fff':D[o.i]):0,t);x.restore()})}
function along(an,t,a,b){const u=Math.max(0,Math.min(1,(t-an.t0)/an.d));
if(an.pts){const n=an.pts.length-1,g=u*n,i=Math.min(n-1,Math.floor(g)),f=g-i,A=an.pts[i],B=an.pts[i+1];return[A[0]+(B[0]-A[0])*f,A[1]+(B[1]-A[1])*f,Math.sin(f*Math.PI)*.14]}
const v=u*u*(3-2*u);return[an.from[0]+(a-an.from[0])*v,an.from[1]+(b-an.from[1])*v,Math.sin(u*Math.PI)*.34]}
requestAnimationFrame(draw);
