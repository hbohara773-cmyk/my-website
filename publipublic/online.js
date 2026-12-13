// ---------- online ----------
function send(o){if(ws&&ws.readyState==1)ws.send(JSON.stringify(o))}
function connect(){clearTimeout(retry);if(!code)return;const old=ws;ws=null;try{old&&old.close()}catch(e){}
const w=ws=new WebSocket(`wss://${location.host}/ws/${code}?`+new URLSearchParams({name:myName(),pid}));
w.binaryType='arraybuffer';lastPong=Date.now();
w.onmessage=e=>{if(w!==ws)return;lastPong=Date.now();if(typeof e.data!='string')return play(e.data);try{onMsg(JSON.parse(e.data))}catch(err){console.error(err)}};
w.onclose=()=>{if(w!==ws||!code)return;sent=false;const p=$('#ping');if(p)p.textContent='Reconnecting…';retry=setTimeout(connect,1500)};
w.onerror=()=>{toast('Secure room connection failed. Opening HTTPS…');setTimeout(()=>{if(location.protocol==='http:')location.replace('https://'+location.host+location.pathname+location.search+location.hash)},1200)}}
setInterval(()=>{if(!code||!ws)return;if(ws.readyState<2&&Date.now()-lastPong>15000)return connect();send({a:'ping',t:Date.now()})},4000);
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&code){lastPong=Date.now()-11000;if(!ws||ws.readyState>1)connect();else send({a:'ping',t:Date.now()});audio()}});
function onMsg(d){
if(d.a=='welcome'||d.a=='lobby'){if(d.id){myId=d.id;sent=false;store('room',code)}players=d.players;host=d.host;const me=players.find(p=>p.id===myId);if(me)mySeat=me.seat;if(!G){show('lobby');lobby()}else ui()}
else if(d.a=='state'){if(!G){mySeat=(players.find(p=>p.id===myId)||{}).seat;G=JSON.parse(JSON.stringify(d.g));enter()}push(d)}
else if(d.a=='pong'){const p=$('#ping');if(p)p.textContent=Date.now()-d.t+' ms'}
else{toast({full:'Room is full',notfound:'Room not found',started:'Game already started'}[d.a]||'Error');if(mode=='on')leave()}}
function lobby(){const rc=$('#rc');if(rc)rc.textContent=code;const active=players.filter(p=>!p.out);const pl=$('#pl');if(pl)pl.innerHTML=active.map((p,i)=>`<p>${esc(p.name)}${p.id===myId?' (You)':''}${p.id===host?' · Host':''}${p.off?' 📴':''}</p>`).join('')+`<p>${active.length}/4</p>`;const sb=$('#sb');if(sb)sb.style.display=host===myId?'':'none'}
function begin(c){mode='on';code=c;pid=store('pid')||Math.random().toString(36).slice(2)+Date.now().toString(36);store('pid',pid);connect()}
async function createRoom(){
const button=document.querySelector('#room .big');
if(button)button.disabled=true;
try{
const res=await fetch('/api/room',{method:'POST',cache:'no-store',headers:{'accept':'application/json'}});
const text=await res.text();
let j={};
try{j=JSON.parse(text)}catch(e){}
if(!res.ok||!j.code)throw new Error(j.error||('Server could not create the room ('+res.status+')'));
begin(j.code);
}catch(e){
console.error('createRoom:',e);
toast(e.message||'Could not create room. Please try again.');
}finally{if(button)button.disabled=false}
}
function joinRoom(){const v=$('#jc').value.trim();if(!/^HB[A-Z0-9]{4}$/.test(v))return toast('Enter a 6-character code starting with HB');begin(v)}
// ---------- voice: 16k/8k ADPCM over the same socket ----------
const STEP=[];for(let i=0,v=7;i<89;i++){STEP.push(Math.min(32767,Math.round(v)));v*=1.1}
const IDX=[-1,-1,-1,-1,2,4,6,8],clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
let mic=null,proc,src,hang=0,idx=0,muted={},nextAt={},hearing=0;
function encode(f,low){const out=new Uint8Array(4+(f.length>>1)),dv=new DataView(out.buffer);let pred=clamp(Math.round(f[0]*32767),-32768,32767);out[0]=low;out[1]=idx;dv.setInt16(2,pred,true);
for(let i=0;i<(f.length&~1);i++){const st=STEP[idx];let d=f[i]*32767-pred,c=0;if(d<0){c=8;d=-d}const q=Math.min(7,Math.floor(d*4/st));c|=q;const dq=(q+.5)*st/4;pred=clamp(pred+(c&8?-dq:dq),-32768,32767)|0;idx=clamp(idx+IDX[q],0,88);out[4+(i>>1)]|=c<<(i&1?4:0)}return out}
function play(ab){const a=audio();if(!a||ab.byteLength<6)return;const u=new Uint8Array(ab),n=u[0],rate=u[1]?8000:16000;let i=Math.min(88,u[2]),pred=new DataView(ab).getInt16(3,true);
const f=new Float32Array((u.length-5)*2);for(let j=0;j<f.length;j++){const c=(u[5+(j>>1)]>>(j&1?4:0))&15,q=c&7,dq=(q+.5)*STEP[i]/4;pred=clamp(pred+(c&8?-dq:dq),-32768,32767)|0;i=clamp(i+IDX[q],0,88);f[j]=pred/32768}
const b=a.createBuffer(1,f.length,rate);b.copyToChannel(f,0);const s=a.createBufferSource();s.buffer=b;s.connect(output(a));
let t=nextAt[n]||0;if(t<a.currentTime||t>a.currentTime+1)t=a.currentTime+.22;s.start(t);nextAt[n]=t+b.duration;hearing=Date.now()+b.duration*1000+250}
let outNode,pend=[],prev=null,chain=[];
function output(a){if(!outNode){outNode=a.createDynamicsCompressor();outNode.threshold.value=-26;outNode.ratio.value=4;const g=a.createGain();g.gain.value=1.5;outNode.connect(g);g.connect(a.destination)}return outNode}
async function togMic(){if(mic)return micOff();const a=audio();
try{mic=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true,autoGainControl:true,channelCount:1}})}catch(e){return toast('Please allow the microphone')}
src=a.createMediaStreamSource(mic);const hp=a.createBiquadFilter(),lp=a.createBiquadFilter(),cm=a.createDynamicsCompressor();hp.type='highpass';hp.frequency.value=100;lp.type='lowpass';lp.frequency.value=7000;cm.threshold.value=-28;cm.ratio.value=3;
proc=a.createScriptProcessor(2048,1,1);chain=[hp,lp,cm];src.connect(hp);hp.connect(lp);lp.connect(cm);cm.connect(proc);proc.connect(a.destination);
proc.onaudioprocess=e=>{if(!ws||ws.readyState!=1)return;const f=e.inputBuffer.getChannelData(0);let sum=0;for(const v of f)sum+=v*v;
if(Math.sqrt(sum/f.length)>(Date.now()<hearing?.03:.008))hang=8;
if(hang<=0){prev=f.slice();pend=[];return}hang--;
if(prev){pend.push(...prev);prev=null}pend.push(...f);
if(ws.bufferedAmount>16000){pend=[];return}
const low=ws.bufferedAmount>4000?1:0,r=a.sampleRate/(low?8000:16000),o=new Float32Array(Math.floor(pend.length/r)&~1);
for(let i=0;i<o.length;i++){let t=0,n=0;for(let j=Math.floor(i*r);j<Math.floor((i+1)*r);j++){t+=pend[j];n++}o[i]=t/(n||1)}
pend.splice(0,Math.floor(o.length*r));ws.send(encode(o,low))};
$('#mic').textContent='🎤 Mic'}
function micOff(){[src,proc,...chain].forEach(n=>n&&n.disconnect());if(mic)mic.getTracks().forEach(t=>t.stop());proc=src=mic=prev=null;pend=[];chain=[];const m=$('#mic');if(m)m.textContent='🔇 Mic'}
function friends(){openM('<h2>Friends’ voices</h2>'+players.filter(p=>p.id!==myId).map(p=>`<button class="btn" onclick="mute('${esc(p.id)}')">${muted[p.id]?'🔇':'🔊'} ${esc(p.name)}</button>`).join('')+'<button class="btn" onclick="closeM()">Done</button>')}
function mute(id){muted[id]=!muted[id];send({a:'mute',id,on:muted[id]});friends()}
