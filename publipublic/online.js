// ---------- online ----------
var hbResuming=false; // true while auto-rejoining after the app was closed
function send(o){if(o.a==='leave')store('room','-');if(ws&&ws.readyState==1)ws.send(JSON.stringify(o))}
var matchWs=null,matchPulse=0,matchTicker=0,matchDeadline=0,matchCount=0,matchReason='';
var expAt=0; // room expiry time (client clock)
var pingAverage=null,pingCandidate='',pingSamples=0;
function online(){openM('<div class="om"><i>⚡</i><h2>Quick Match</h2><p>Your match starts in a few seconds.</p></div><button class="btn" onclick="findMatch()">Find match</button><button class="btn" onclick="closeM()">Cancel</button>')}
function findMatch(){
if(matchWs&&matchWs.readyState<2)return;
openM('<div class="om find"><i>⚡</i><h2>Finding players…</h2></div><p id="match-status">Connecting to matchmaking…</p><button class="btn" onclick="cancelMatch()">Cancel search</button>');
let matchPid=store('pid');if(!matchPid){matchPid=Math.random().toString(36).slice(2)+Date.now().toString(36);store('pid',matchPid)}
const m=matchWs=new WebSocket(`wss://${location.host}/match?`+new URLSearchParams({name:myName(),pid:matchPid}));
m.onopen=()=>{matchPulse=setInterval(()=>{if(m.readyState===1)m.send(JSON.stringify({a:'ping',t:Date.now()}))},2000)};
const searchStart=Date.now();
matchTicker=setInterval(()=>{const s=$('#match-status');if(!s||!matchDeadline)return;
const total=Math.max(1,matchDeadline-searchStart),n=Math.max(matchCount,Math.min(4,1+Math.floor((Date.now()-searchStart)/total*4)));
s.textContent=matchReason||`Matching players… ${'🟢'.repeat(n)}${'⚪'.repeat(4-n)} ${n}/4`},200);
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
if(d.a=='welcome'||d.a=='lobby'){if(d.id){hbResuming=false;if(d.expiresAt&&d.serverNow)expAt=d.expiresAt-d.serverNow+Date.now();else if(d.a=='welcome')expAt=0;myId=d.id;sent=false;store('room',code);store('gtype',gameType);for(const id in muted)if(muted[id])send({a:'mute',id,on:true})}players=d.players;host=d.host;const me=players.find(p=>p.id===myId);if(me)mySeat=me.seat;if(!G){show('lobby');lobby()}else ui()}
else if(d.a=='state'){if(d.g.winner!=null)store('room','-');if(d.serverNow)serverOffset=Date.now()-d.serverNow;if(!G){mySeat=(players.find(p=>p.id===myId)||{}).seat;G=JSON.parse(JSON.stringify(d.g));enter()}push(d)}
else if(d.a=='waiting'){const s=$('#room-status');if(s)s.textContent=d.reason}
else if(d.a=='speaking'){if(d.on)speakingUntil[d.seat]=Date.now()+1500;else delete speakingUntil[d.seat]}
else if(d.a=='pong'){networkPing(Date.now()-d.t)}
else if(d.a=='chat'){window.HBChat&&HBChat.receive(d)}
else{
const msgs={full:'This room is full. Please create another room and play.',notfound:'Room not found.',started:"This game has already started. You can't join this room.",expired:'This room has expired. Please create a new room.',out:'You are out of this match.'};
const msg=msgs[d.a]||'Error';
const silent=hbResuming&&d.a!='out';hbResuming=false;store('room','-');
if(mode=='on')leave();
if(!silent)openM('<h2>🎲 HB LUDO</h2><p>'+esc(msg)+'</p><button class="btn" onclick="closeM()">OK</button>');
}}
function lobby(){const rc=$('#rc');if(rc)rc.textContent=code;const active=players.filter(p=>!p.out);const pl=$('#pl');if(pl)pl.innerHTML=active.map(p=>`<p>${esc(p.name)}${p.id===myId?' (You)':''}${p.id===host?' · Host':''}${p.off?' 📴':''}</p>`).join('')+`<p>${active.length}/4</p>`;const status=$('#room-status');if(status)status.textContent='';const sb=$('#sb');if(sb)sb.style.display=host===myId?'':'none'}
function networkStatus(status){const p=$('#ping');if(p){p.className='net-status '+status;p.innerHTML='<i class="tower"><b></b><b></b><b></b><b></b></i><span>'+ (status==='live'?'LIVE':status==='reconnecting'?'RECONNECTING':'CONNECTING')+'</span>'}const live=$('#lobby-live');if(live)live.classList.toggle('on',status==='live')}
function networkPing(ms){pingAverage=pingAverage==null?ms:pingAverage*.7+ms*.3;const state=pingAverage<250?'good':pingAverage<500?'medium':'poor';if(state!==pingCandidate){pingCandidate=state;pingSamples=1}else pingSamples++;if(pingSamples<2)return;const p=$('#ping');if(!p)return;p.className='net-status '+state;p.innerHTML='<i class="tower"><b></b><b></b><b></b><b></b></i><span>'+(state==='poor'?'WEAK':state==='medium'?'FAIR':'LIVE')+'</span>'}
function micIcon(on){const m=$('#mic');if(!m)return;m.innerHTML=on?'<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="9" y="3" width="6" height="12" rx="3"></rect><path d="M5 11a7 7 0 0 0 14 0M12 18v3m-4 0h8"></path></svg>':'<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="9" y="3" width="6" height="12" rx="3"></rect><path d="M5 11a7 7 0 0 0 14 0M12 18v3m-4 0h8M3 3l18 18"></path></svg>';m.title=on?'Microphone on':'Microphone off';m.setAttribute('aria-label',on?'Turn microphone off':'Turn microphone on')}
function begin(c,matched=false){mode='on';gameType=matched?'Online':'Friends';code=c;pingAverage=null;pingCandidate='';pingSamples=0;pid=store('pid')||Math.random().toString(36).slice(2)+Date.now().toString(36);store('pid',pid);connect()}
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
var STEP=[];for(let i=0,v=7;i<89;i++){STEP.push(Math.min(32767,Math.round(v)));v*=1.1}
var IDX=[-1,-1,-1,-1,2,4,6,8],clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
var mic=null,proc,src,hang=0,idx=0,muted={},nextAt={},hearing=0,talking=false;
function encode(f,low){const out=new Uint8Array(5+(f.length>>1)),dv=new DataView(out.buffer);let pred=clamp(Math.round(f[0]*32767),-32768,32767);out[0]=mySeat;out[1]=low;out[2]=idx;dv.setInt16(3,pred,true);
for(let i=0;i<(f.length&~1);i++){const st=STEP[idx];let d=f[i]*32767-pred,c=0;if(d<0){c=8;d=-d}const q=Math.min(7,Math.floor(d*4/st));c|=q;const dq=(q+.5)*st/4;pred=clamp(pred+(c&8?-dq:dq),-32768,32767)|0;idx=clamp(idx+IDX[q],0,88);out[5+(i>>1)]|=c<<(i&1?4:0)}return out}
function play(ab){const a=audio();if(!a||ab.byteLength<6)return;const u=new Uint8Array(ab),n=u[0],rate=u[1]?8000:16000,speaker=players.find(p=>p.seat===n);if(speaker&&muted[speaker.id])return;let i=Math.min(88,u[2]),pred=new DataView(ab).getInt16(3,true);
const f=new Float32Array((u.length-5)*2);for(let j=0;j<f.length;j++){const c=(u[5+(j>>1)]>>(j&1?4:0))&15,q=c&7,dq=(q+.5)*STEP[i]/4;pred=clamp(pred+(c&8?-dq:dq),-32768,32767)|0;i=clamp(i+IDX[q],0,88);f[j]=pred/32768}
let energy=0;for(let j=0;j<f.length;j++)energy+=f[j]*f[j];if(Math.sqrt(energy/f.length)>.012)speakingUntil[n]=Date.now()+400;
let t=nextAt[n]||0;if(t>a.currentTime+1.2)return; // too far behind: skip, never overlap voices
const fresh=t<a.currentTime;if(fresh)t=a.currentTime+.22;
const o=smooth(n,f,rate,a.sampleRate,fresh);if(!o.length)return;
const b=a.createBuffer(1,o.length,a.sampleRate);b.copyToChannel(o,0);const s=a.createBufferSource();s.buffer=b;s.connect(output(a));s.start(t);nextAt[n]=t+b.duration;hearing=Date.now()+b.duration*1000+250}
var outNode,pend=[],prev=null,chain=[],tone={},workletReady=null;
// one smooth stream per speaker (cubic resampling carried across packets, so joins do not click)
function smooth(n,f,rate,out,fresh){let q=tone[n];if(!q||q.rate!==rate||fresh)q=tone[n]={rate,h:[0,0,0],p:1};
const s=new Float32Array(f.length+3);s.set(q.h);s.set(f,3);const step=rate/out,o=[];let p=q.p;
for(;p<s.length-2;p+=step){const i=Math.floor(p),u=p-i,A=s[i-1],B=s[i],C=s[i+1],D=s[i+2];o.push(B+.5*u*(C-A+u*(2*A-5*B+4*C-D+u*(3*(B-C)+D-A))))}
q.p=p-f.length;q.h=[s[s.length-3],s[s.length-2],s[s.length-1]];return Float32Array.from(o)}
function output(a){if(!outNode){outNode=a.createDynamicsCompressor();outNode.threshold.value=-26;outNode.ratio.value=4;const g=a.createGain();g.gain.value=1.5;const lim=a.createDynamicsCompressor();lim.threshold.value=-3;lim.knee.value=0;lim.ratio.value=20;lim.attack.value=.002;lim.release.value=.1;outNode.connect(g);g.connect(lim);lim.connect(a.destination)}return outNode}
async function togMic(){if(mic)return micOff();const a=audio();if(!a)return toast('Audio is not supported in this browser');
try{mic=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true,autoGainControl:true,channelCount:1}})}catch(e){return toast('Please allow the microphone')}
src=a.createMediaStreamSource(mic);const hp=a.createBiquadFilter(),lp=a.createBiquadFilter(),cm=a.createDynamicsCompressor();hp.type='highpass';hp.frequency.value=100;lp.type='lowpass';lp.frequency.value=7000;cm.threshold.value=-28;cm.ratio.value=3;
chain=[hp,lp,cm];src.connect(hp);hp.connect(lp);lp.connect(cm);
const stream=mic,handle=f=>{if(mic!==stream||!ws||ws.readyState!=1)return;let sum=0;for(const v of f)sum+=v*v;
if(Math.sqrt(sum/f.length)>(Date.now()<hearing?.016:.007)){hang=14;speakingUntil[mySeat]=Date.now()+400;if(!talking){talking=true;send({a:'speaking',on:true})}}
if(hang<=0){if(talking){talking=false;send({a:'speaking',on:false})}prev=f.slice();pend=[];return}hang--;
if(prev){pend.push(...prev);prev=null}pend.push(...f);
if(ws.bufferedAmount>16000){pend=[];prev=f.slice();return}
const low=ws.bufferedAmount>6000?1:0,r=a.sampleRate/(low?8000:16000),o=new Float32Array(Math.floor(pend.length/r)&~1);
for(let i=0;i<o.length;i++){let t=0,n=0;for(let j=Math.floor(i*r);j<Math.floor((i+1)*r);j++){t+=pend[j];n++}o[i]=t/(n||1)}
pend.splice(0,Math.floor(o.length*r));ws.send(encode(o,low))};
micIcon(true);
let node=null;
if(a.audioWorklet&&window.AudioWorkletNode)try{
if(!workletReady){const u=URL.createObjectURL(new Blob(["registerProcessor('hb-mic',class extends AudioWorkletProcessor{constructor(){super();this.b=new Float32Array(2048);this.n=0}process(i){const c=i[0]&&i[0][0];if(c)for(let j=0;j<c.length;j++){this.b[this.n++]=c[j];if(this.n===2048){this.port.postMessage(this.b.slice());this.n=0}}return true}})"],{type:'application/javascript'}));workletReady=a.audioWorklet.addModule(u)}
await workletReady;if(mic!==stream)return;
node=new AudioWorkletNode(a,'hb-mic');node.port.onmessage=e=>handle(e.data)}catch(e){workletReady=null;node=null}
if(mic!==stream)return;
if(!node){node=a.createScriptProcessor(2048,1,1);node.onaudioprocess=e=>{e.outputBuffer.getChannelData(0).fill(0);handle(e.inputBuffer.getChannelData(0))}}
proc=node;cm.connect(proc);proc.connect(a.destination)}
function micOff(){if(talking)send({a:'speaking',on:false});talking=false;delete speakingUntil[mySeat];[src,proc,...chain].forEach(n=>n&&n.disconnect());if(mic)mic.getTracks().forEach(t=>t.stop());proc=src=mic=prev=null;pend=[];chain=[];micIcon(false)}
function friends(){openM('');$('#mb').classList.add('voice-panel');renderFriends()}
function renderFriends(){
const list=players.filter(p=>!p.out);
$('#mb').innerHTML='<h2>🔊 Players’ sound</h2>'+ (list.length?list.map(p=>{const self=p.id===myId,speaking=Date.now()<(speakingUntil[p.seat]||0);return`<div class="voice-row ${speaking?'speaking':''}" data-seat="${p.seat}"><span class="voice-indicator"></span><span class="voice-name">${esc(p.name)}${self?' (You)':''}<small class="voice-state">${speaking?' · Speaking':''}${p.off?' (offline)':''}</small></span>${self?'':`<button class="btn" onclick="mute('${esc(p.id)}')">${muted[p.id]?'Unmute':'Mute'}</button>`}</div>`}).join(''):'<p>No players connected.</p>')+'<button class="btn" onclick="closeM()">Done</button>';
}
function updateVoicePanel(){document.querySelectorAll('.voice-row[data-seat]').forEach(row=>{const seat=Number(row.dataset.seat),speaking=Date.now()<(speakingUntil[seat]||0);row.classList.toggle('speaking',speaking);const state=row.querySelector('.voice-state');if(state){const p=players.find(x=>x.seat===seat);state.textContent=(speaking?' · Speaking':'')+(p&&p.off?' (offline)':'')}})}
function mute(id){muted[id]=!muted[id];send({a:'mute',id,on:muted[id]});renderFriends()}

// ================= Room timer, neon Share button, invite link =================
(function(){
const st=document.createElement('style');
st.textContent='.neon-share{border:2px solid #00e5ff!important;color:#fff!important;background:#0d0a2a!important;box-shadow:0 0 12px #00e5ff,inset 0 0 8px #00e5ff55;text-shadow:0 0 6px #00e5ff;animation:nsp 2s ease-in-out infinite}@keyframes nsp{50%{box-shadow:0 0 22px #00e5ff,inset 0 0 12px #00e5ff88}}.room-timer{color:#f7c815;font-weight:700;text-align:center;margin:8px 0}';
document.head.appendChild(st);
})();
var fmtT=ms=>{const s=Math.max(0,Math.ceil(ms/1000));return String(Math.floor(s/60)).padStart(2,'0')+':'+String(s%60).padStart(2,'0')};

// Lobby screen: countdown + Share button (added once, updated every 0.5s)
setInterval(()=>{
if(!code||G||mode!='on')return;
const sb=$('#sb');if(!sb||!sb.parentNode)return;
if(!$('#share')){
const t=document.createElement('p');t.id='rt';t.className='room-timer';
const b=document.createElement('button');b.id='share';b.className='btn neon-share';b.textContent='🔗 Share invite';b.onclick=shareRoom;
sb.parentNode.insertBefore(t,sb);sb.parentNode.insertBefore(b,sb);
}
const t=$('#rt');if(t)t.textContent=expAt?'⏳ Room closes in '+fmtT(expAt-Date.now()):'';
},500);

function shareRoom(){
const text='🎲 HB LUDO\n'+location.origin+'/?join='+code;
if(navigator.share)navigator.share({text}).catch(()=>{});
else if(navigator.clipboard)navigator.clipboard.writeText(text).then(()=>toast('Invite copied'));
else toast(text);
}

// Invite link page: /?join=CODE
async function checkInvite(){
const c=(new URLSearchParams(location.search).get('join')||'').toUpperCase();
if(!/^HB[A-Z0-9]{4}$/.test(c))return;
history.replaceState(null,'',location.pathname);
let j;try{j=await(await fetch('/api/room/'+c,{cache:'no-store'})).json()}catch(e){return toast('Could not check the room')}
const msg={notfound:'Room not found.',expired:'This room has expired. Please create a new room.',started:"This game has already started. You can't join this room.",full:'This room is full. Please create another room and play.'}[j.state];
if(msg)return openM('<h2>🎲 HB LUDO</h2><p>'+msg+'</p><button class="btn" onclick="closeM()">OK</button>');
const end=j.expiresAt-j.serverNow+Date.now();
openM('<h2>🎲 HB LUDO</h2><p><b>'+esc(j.host)+'</b> invited you to play!</p><p>Room <b>'+c+'</b> · closes in <b id="inv-t">'+fmtT(end-Date.now())+'</b></p><button class="btn neon-share" onclick="closeM();begin(\''+c+'\')">Join game</button>');
const iv=setInterval(()=>{const e=$('#inv-t');if(!e)return clearInterval(iv);e.textContent=fmtT(end-Date.now())},500);
}

// App was closed during a room/game: rejoin it automatically
function hbResume(){
const c=store('room')||'';
if(!/^HB[A-Z0-9]{4}$/.test(c))return false;
const join=(new URLSearchParams(location.search).get('join')||'').toUpperCase();
if(join&&join!==c)return false; // a different invite takes priority
if(join)history.replaceState(null,'',location.pathname);
hbResuming=true;
begin(c,store('gtype')==='Online');
return true;
}
addEventListener('load',()=>{if(!hbResume())checkInvite()});
