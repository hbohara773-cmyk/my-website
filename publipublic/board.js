function box(a,b,w,h,r){x.beginPath();x.moveTo(a+r,b);x.arcTo(a+w,b,a+w,b+h,r);x.arcTo(a+w,b+h,a,b+h,r);x.arcTo(a,b+h,a,b,r);x.arcTo(a,b,a+w,b,r);x.fill()}
const base=document.createElement('canvas');
function shade(a,b,w,h,i){const g=x.createLinearGradient(a,b,a+w,b+h);g.addColorStop(0,C[i]);g.addColorStop(1,D[i]);return g}
function board(W){base.width=base.height=W;x=base.getContext('2d');const s=W/15;
x.fillStyle='#fbfaff';x.fillRect(0,0,W,W);x.lineWidth=Math.max(1,s*.04);x.strokeStyle='#9d97c4';
for(let r=0;r<15;r++)for(let c=0;c<15;c++)if((c>5&&c<9)!=(r>5&&r<9))x.strokeRect(c*s,r*s,s,s);
for(let i=0;i<4;i++){[T[ST[i]],...[0,1,2,3,4].map(k=>HC(i,k))].forEach(([c,r])=>{x.fillStyle=shade(c*s,r*s,s,s,i);x.fillRect(c*s+1,r*s+1,s-2,s-2)});
const[bx,by]=BO[i];x.fillStyle=shade(bx*s,by*s,6*s,6*s,i);x.fillRect(bx*s,by*s,6*s,6*s);
x.fillStyle='rgba(255,255,255,.18)';box((bx+.2)*s,(by+.2)*s,5.6*s,2*s,s*.5);
x.shadowColor='rgba(0,0,0,.4)';x.shadowBlur=s*.5;x.fillStyle='#fff';box((bx+.7)*s,(by+.55)*s,4.6*s,4.6*s,s*.8);x.shadowBlur=0;
for(let k=0;k<4;k++){const a=(bx+[1.9,4.1][k%2])*s,b=(by+[1.7,3.7][k>>1])*s;x.fillStyle=shade(a-s*.7,b-s*.7,s*1.4,s*1.4,i);x.beginPath();x.arc(a,b,s*.7,0,7);x.fill();x.fillStyle='rgba(255,255,255,.75)';x.beginPath();x.arc(a,b,s*.46,0,7);x.fill()}}
[[6,6,6,9],[6,6,9,6],[9,6,9,9],[6,9,9,9]].forEach((q,i)=>{x.fillStyle=shade(6*s,6*s,3*s,3*s,i);x.strokeStyle='#fff';x.beginPath();x.moveTo(q[0]*s,q[1]*s);x.lineTo(q[2]*s,q[3]*s);x.lineTo(7.5*s,7.5*s);x.closePath();x.fill();x.stroke()});
x.fillStyle='#e0a100';x.font=`${s*.85}px sans-serif`;x.textAlign='center';x.textBaseline='middle';[8,21,34,47].forEach(a=>x.fillText('★',(T[a][0]+.5)*s,(T[a][1]+.55)*s));x=ctx}
