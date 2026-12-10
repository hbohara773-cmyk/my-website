/* HB Ludo — voice: mic capture + playback over the room WebSocket */
let localStream=null,actx=null,proc=null,srcN=null,mg=null,pctx=null,playAt=0,micOn=false;
function ensurePlay(){if(!pctx){try{pctx=new(window.AudioContext||webkitAudioContext)({sampleRate:8000})}catch(e){pctx=new(window.AudioContext||webkitAudioContext)()}}if(pctx.state=='suspended')pctx.resume().catch(()=>{})}
function playBuf(ab){ensurePlay();const i16=new Int16Array(ab);if(!i16.length)return;const f=new Float32Array(i16.length);for(let i=0;i<i16.length;i++)f[i]=i16[i]/32768;const b=pctx.createBuffer(1,f.length,8000);b.copyToChannel(f,0);const s=pctx.createBufferSource();s.buffer=b;s.connect(pctx.destination);let t=Math.max(pctx.currentTime+.06,playAt);if(t-pctx.currentTime>.7)t=pctx.currentTime+.06;s.start(t);playAt=t+b.duration}
function stopAudio(){micOn=false;if(proc){try{proc.disconnect()}catch(e){}proc=null}if(srcN){try{srcN.disconnect()}catch(e){}srcN=null}if(mg){try{mg.disconnect()}catch(e){}mg=null}if(actx){try{actx.close()}catch(e){}actx=null}}
function voice(){}
function togMic(){
if(micOn){stopAudio();if(localStream){localStream.getTracks().forEach(t=>t.stop());localStream=null}$('#mic').classList.add('off');toast('Mic off');return}
navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true,channelCount:1}}).then(s=>{
localStream=s;
try{actx=new(window.AudioContext||webkitAudioContext)({sampleRate:8000})}catch(e){actx=new(window.AudioContext||webkitAudioContext)()}
const ratio=actx.sampleRate/8000;
srcN=actx.createMediaStreamSource(s);proc=actx.createScriptProcessor(1024,1,1);mg=actx.createGain();mg.gain.value=0;
proc.onaudioprocess=e=>{if(!micOn||!ws||ws.readyState!=1)return;const f=e.inputBuffer.getChannelData(0),n=Math.floor(f.length/ratio),o=new Int16Array(n);for(let i=0;i<n;i++){let v=f[Math.floor(i*ratio)];v=v>1?1:v<-1?-1:v;o[i]=v<0?v*32768:v*32767}try{ws.send(o.buffer)}catch(err){}};
srcN.connect(proc);proc.connect(mg);mg.connect(actx.destination);
micOn=true;ensurePlay();$('#mic').classList.remove('off');toast('Mic on');
}).catch(()=>toast('Microphone not available'))}
const _connect=connect;
connect=function(c){_connect(c);if(!ws)return;ws.binaryType='arraybuffer';ws.onmessage=e=>{if(typeof e.data!='string'){playBuf(e.data);return}let d;try{d=JSON.parse(e.data)}catch(err){return}onMsg(d)}};
