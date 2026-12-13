// ---------- online ----------
function send(o){if(ws&&ws.readyState==1)ws.send(JSON.stringify(o))}
let matchWs=null,matchPulse=0,matchTicker=0,matchDeadline=0,matchCount=0,matchReason='';
function online(){openM('<h2>🌐 Find a match</h2><p>Search for up to 30 seconds. Four players start immediately; groups of two or three start when the timer ends. If only one player is online, the search keeps waiting for another player.</p><button class="btn" onclick="findMatch()">Find match</button><button class="btn" onclick="closeM()">Cancel</button>')}
function findMatch(){
if(matchWs&&matchWs.readyState<2)return;
openM('<h2>Finding players…</h2><p id="match-status">Connecting to matchmaking…</p><button class="btn" onclick="cancelMatch()">Cancel search</button>');
let matchPid=store('pid');if(!matchPid){matchPid=Math.random().toString(36).slice(2)+Date.now().toString(36);store('pid',matchPid)}
const m=matchWs=new WebSocket(`wss://${location.host}/match?`+new URLSearchParams({name:myName(),pid:matchPid}));
m.onopen=()=>{matchPulse=setInterval(()=>{if(m.readyState===1)m.send(JSON.stringify({a:'ping',t:Date.now()}))},8000)};
matchTicker=setInterval(()=>{const s=$('#match-status');if(s&&matchDeadline){const sec=Math.max(0,Math.ceil((matchDeadline-Date.now())/1000));s.textContent=matchReason?`${matchReason} (${sec}s)`: `Players online: ${matchCount}. Starting in ${sec}s…`}},500);
m.onmessage=e=>{
if(m!==matchWs)return;
let d;try{d=JSON.parse(e.data)}catch{return}
if(d.a=='queue'){
matchCount=d.players;matchReason=d.reason||'';matchDeadline=Date.now()+(d.remaining||0);
}else if(d.a=='matched'){
clearInterval(matchPulse);clearInterval(matchTicker);matchPulse=matchTicker=0;matchWs=null;m.close();closeM();begin(d.code,true);
}else if(d.a=='error'){toast(d.message||'Matchmaking is unavailable');cancelMatch()}
};
m.onerror=()=>{toast('Could not connect to matchmaking');cancelMatch()};
m.onclose=()=>{if(matchWs===m){matchWs=null;clearInterval(matchPulse);clearInterval(matchTicker);matchPulse=matchTicker=0;closeM();toast('Matchmaking connection closed')}};
}
function cancelMatch(){
const m=matchWs;matchWs=null;clearInterval(matchPulse);clearInterval(matchTicker);matchPulse=matchTicker=0;
if(m&&m.readyState===1){try{m.send(JSON.stringify({a:'cancel'}))}catch{}}
if(m&&m.readyState<2)try{m.close()}catch{}
closeM();
}
function connect(){clearTimeout(retry);if(!code)return;const old=ws;ws=null;try{old&&old.close()}catch(e){}
const w=ws=new WebSocket(`wss://${location.host}/ws/${code}?`+new URLSearchParams({name:myName(),pid}));
w.binaryType='arraybuffer';lastPong=Date.now();
w.onopen=()=>networkStatus('live');
w.onmessage=e=>{if(w!==ws)return;lastPong=Date.now();if(typeof e.data!='string')return play(e.data);try{onMsg(JSON.parse(e.data))}catch(err){console.error(err)}};
w.onclose=()=>{if(w!==ws||!code)return;sent=false;networkStatus('reconnecting');retry=setTimeout(connect,1500)};
w.onerror=()=>{toast('Secure room connection failed. Opening HTTPS…');setTimeout(()=>{if(location.protocol==='http:')location.replace('https://'+location.host+location.pathname+location.search+location.hash)},1200)}}
setInterval(()=>{if(!code||!ws)return;if(ws.readyState<2&&Date.now()-lastPong>15000)return connect();send({a:'ping',t:Date.now()})},4000);
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&code){lastPong=Date.now()-11000;if(!ws||ws.readyState>1)connect();else send({a:'ping',t:Date.now()});audio()}});
function onMsg(d){
if(d.a=='welcome'||d.a=='lobby'){if(d.id){myId=d.id;sent=false;store('room',code);for(const id in muted)if(muted[id])send({a:'mute',id,on:true})}players=d.players;host=d.host;const me=players.find(p=>p.id===myId);if(me)mySeat=me.seat;if(!G){show('lobby');lobby()}else ui()}
else if(d.a=='state'){if(d.serverNow)serverOffset=Date.now()-d.serverNow;if(!G){mySeat=(players.find(p=>p.id===myId)||{}).seat;G=JSON.parse(JSON.stringify(d.g));enter()}push(d)}
else if(d.a=='waiting'){const s=$('#room-status');if(s)s.textContent=d.reason}
else if(d.a=='speaking'){if(d.on)speakingUntil[d.seat]=Date.now()+1500;else delete speakingUntil[d.seat]}
else if(d.a=='pong'){networkPing(Date.now()-d.t)}
else{toast({full:'Room is full',notfound:'Room not found',started:'Game already started',out:'You are out of this match'}[d.a]||'Error');if(mode=='on')leave()}}
function lobby(){const rc=$('#rc');if(rc)rc.textContent=code;const active=players.filter(p=>!p.out);const pl=$('#pl');if(pl)pl.innerHTML=active.map(p=>`<p>${esc(p.name)}${p.id===myId?' (You)':''}${p.id===host?' · Host':''}${p.off?' 📴':''}</p>`).join('')+`<p>${active.length}/4</p>`;const status=$('#room-status');if(status)status.textContent='';const sb=$('#sb');if(sb)sb.style.display=host===myId?'':'none'}
function networkStatus(status){const p=$('#ping');if(p){p.className='net-status '+status;p.innerHTML='<i class="tower"><b></b><b></b><b></b><b></b></i><span>'+ (status==='live'?'LIVE':status==='reconnecting'?'RECONNECTING':'CONNECTING')+'</span>'}const live=$('#lobby-live');if(live)live.classList.toggle('on',status==='live')}
function networkPing(ms){const state=ms<180?'good':ms<350?'medium':'poor',p=$('#ping');if(!p)return;p.className='net-status '+state;p.innerHTML='<i class="tower"><b></b><b></b><b></b><b></b></i><span>'+(state==='poor'?'WEAK':state==='medium'?'FAIR':'LIVE')+'</span>'}
function begin(c,matched=false){mode='on';gameType=matched?'Online':'Friends';code=c;pid=store('pid')||Math.random().toString(36).slice(2)+Date.now().toString(36);store('pid',pid);connect()}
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
let mic=null,proc,src,hang=0,idx=0,muted={},nextAt={},hearing=0,talking=false;
function encode(f,low){const out=new Uint8Array(5+(f.length>>1)),dv=new DataView(out.buffer);let pred=clamp(Math.round(f[0]*32767),-32768,32767);out[0]=mySeat;out[1]=low;out[2]=idx;dv.setInt16(3,pred,true);
for(let i=0;i<(f.length&~1);i++){const st=STEP[idx];let d=f[i]*32767-pred,c=0;if(d<0){c=8;d=-d}const q=Math.min(7,Math.floor(d*4/st));c|=q;const dq=(q+.5)*st/4;pred=clamp(pred+(c&8?-dq:dq),-32768,32767)|0;idx=clamp(idx+IDX[q],0,88);out[5+(i>>1)]|=c<<(i&1?4:0)}return out}
function play(ab){const a=audio();if(!a||ab.byteLength<6)return;const u=new Uint8Array(ab),n=u[0],rate=u[1]?8000:16000,speaker=players.find(p=>p.seat===n);if(speaker&&muted[speaker.id])return;let i=Math.min(88,u[2]),pred=new DataView(ab).getInt16(3,true);
const f=new Float32Array((u.length-5)*2);for(let j=0;j<f.length;j++){const c=(u[5+(j>>1)]>>(j&1?4:0))&15,q=c&7,dq=(q+.5)*STEP[i]/4;pred=clamp(pred+(c&8?-dq:dq),-32768,32767)|0;i=clamp(i+IDX[q],0,88);f[j]=pred/32768}
let energy=0;for(let j=0;j<f.length;j++)energy+=f[j]*f[j];if(Math.sqrt(energy/f.length)>.012)speakingUntil[n]=Date.now()+400;
const b=a.createBuffer(1,f.length,rate);b.copyToChannel(f,0);const s=a.createBufferSource();s.buffer=b;s.connect(output(a));
let t=nextAt[n]||0;if(t<a.currentTime||t>a.currentTime+1)t=a.currentTime+.22;s.start(t);nextAt[n]=t+b.duration;hearing=Date.now()+b.duration*1000+250}
let outNode,pend=[],prev=null,chain=[];
function output(a){if(!outNode){outNode=a.createDynamicsCompressor();outNode.threshold.value=-26;outNode.ratio.value=4;const g=a.createGain();g.gain.value=1.5;outNode.connect(g);g.connect(a.destination)}return outNode}
async function togMic(){if(mic)return micOff();const a=audio();if(!a)return toast('Audio is not supported in this browser');
try{mic=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true,autoGainControl:true,channelCount:1}})}catch(e){return toast('Please allow the microphone')}
src=a.createMediaStreamSource(mic);const hp=a.createBiquadFilter(),lp=a.createBiquadFilter(),cm=a.createDynamicsCompressor();hp.type='highpass';hp.frequency.value=100;lp.type='lowpass';lp.frequency.value=7000;cm.threshold.value=-28;cm.ratio.value=3;
proc=a.createScriptProcessor(2048,1,1);chain=[hp,lp,cm];src.connect(hp);hp.connect(lp);lp.connect(cm);cm.connect(proc);proc.connect(a.destination);
proc.onaudioprocess=e=>{e.outputBuffer.getChannelData(0).fill(0);if(!ws||ws.readyState!=1)return;const f=e.inputBuffer.getChannelData(0);let sum=0;for(const v of f)sum+=v*v;
if(Math.sqrt(sum/f.length)>(Date.now()<hearing?.03:.008)){hang=8;if(!talking){talking=true;send({a:'speaking',on:true})}}
if(hang<=0){if(talking){talking=false;send({a:'speaking',on:false})}prev=f.slice();pend=[];return}hang--;
if(prev){pend.push(...prev);prev=null}pend.push(...f);
if(ws.bufferedAmount>12000){pend=[];prev=f.slice();return}
const low=ws.bufferedAmount>1800?1:0,r=a.sampleRate/(low?8000:16000),o=new Float32Array(Math.floor(pend.length/r)&~1);
for(let i=0;i<o.length;i++){let t=0,n=0;for(let j=Math.floor(i*r);j<Math.floor((i+1)*r);j++){t+=pend[j];n++}o[i]=t/(n||1)}
pend.splice(0,Math.floor(o.length*r));ws.send(encode(o,low))};
$('#mic').textContent='🎙️';$('#mic').title='Microphone on'}
function micOff(){if(talking)send({a:'speaking',on:false});talking=false;[src,proc,...chain].forEach(n=>n&&n.disconnect());if(mic)mic.getTracks().forEach(t=>t.stop());proc=src=mic=prev=null;pend=[];chain=[];const m=$('#mic');if(m){m.textContent='🔇';m.title='Microphone off'}}
function friends(){openM('');$('#mb').classList.add('voice-panel');renderFriends()}
function renderFriends(){
const list=players.filter(p=>!p.out);
$('#mb').innerHTML='<h2>🔊 Players’ sound</h2>'+ (list.length?list.map(p=>{const self=p.id===myId,speaking=Date.now()<(speakingUntil[p.seat]||0);return`<div class="voice-row ${speaking?'speaking':''}" data-seat="${p.seat}"><span class="voice-indicator"></span><span class="voice-name">${esc(p.name)}${self?' (You)':''}<small class="voice-state">${speaking?' · Speaking':''}${p.off?' (offline)':''}</small></span>${self?'':`<button class="btn" onclick="mute('${esc(p.id)}')">${muted[p.id]?'Unmute':'Mute'}</button>`}</div>`}).join(''):'<p>No players connected.</p>')+'<button class="btn" onclick="closeM()">Done</button>';
}
function updateVoicePanel(){document.querySelectorAll('.voice-row[data-seat]').forEach(row=>{const seat=Number(row.dataset.seat),speaking=Date.now()<(speakingUntil[seat]||0);row.classList.toggle('speaking',speaking);const state=row.querySelector('.voice-state');if(state){const p=players.find(x=>x.seat===seat);state.textContent=(speaking?' · Speaking':'')+(p&&p.off?' (offline)':'')}})}
function mute(id){muted[id]=!muted[id];send({a:'mute',id,on:muted[id]});renderFriends()}
