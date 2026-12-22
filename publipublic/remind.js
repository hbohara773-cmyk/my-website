(function(){
document.head.insertAdjacentHTML('beforeend','<style>body.hb-cpu [class^="hbc-"],body.hb-cpu [id^="hbc"]{display:none!important}#ping span{display:none}#nudge{position:fixed;left:50%;top:12%;transform:translateX(-50%);z-index:60;background:#ffd45a;color:#1b0f3d;font-weight:700;padding:10px 18px;border-radius:24px;box-shadow:0 0 22px #ffd45a;white-space:nowrap;pointer-events:none;animation:ng .8s infinite}@keyframes ng{50%{margin-top:-7px}}#nudge[hidden]{display:none}</style>');
document.body.insertAdjacentHTML('beforeend','<div id="nudge" hidden></div>');
const n=document.getElementById('nudge');let key='',since=0,last=0,ac;
function meow(){try{ac=ac||new(window.AudioContext||webkitAudioContext)();ac.resume();const o=ac.createOscillator(),f=ac.createBiquadFilter(),g=ac.createGain(),t=ac.currentTime;o.type='sawtooth';f.type='bandpass';f.Q.value=4;o.frequency.setValueAtTime(520,t);o.frequency.linearRampToValueAtTime(820,t+.18);o.frequency.linearRampToValueAtTime(440,t+.6);f.frequency.setValueAtTime(900,t);f.frequency.linearRampToValueAtTime(1800,t+.25);f.frequency.linearRampToValueAtTime(800,t+.6);g.gain.setValueAtTime(.001,t);g.gain.linearRampToValueAtTime(.35,t+.08);g.gain.exponentialRampToValueAtTime(.001,t+.65);o.connect(f);f.connect(g);g.connect(ac.destination);o.start(t);o.stop(t+.7)}catch(e){}}
document.body.insertAdjacentHTML('beforeend','<div id="hand" hidden style="position:fixed;z-index:59;font-size:38px;pointer-events:none;animation:ng .6s infinite">👆</div>');
const hand=document.getElementById('hand');
function place(){const cat=document.querySelector('.hbc-cat'),c=cat&&cat.getBoundingClientRect();
if(c&&c.width){n.style.left=Math.max(130,Math.min(innerWidth-130,c.left+c.width/2))+'px';n.style.top=(c.top-44)+'px'}else{n.style.left='50%';n.style.top='12%'}
let x,y;if(G.rolled){const b=document.getElementById('cv').getBoundingClientRect(),p=[[.2,.2],[.8,.2],[.8,.8],[.2,.8]][G.turn!=null?G.seats[G.turn]:0];x=b.left+b.width*p[0];y=b.top+b.height*p[1]}else{const d=dieEl(G.seats[G.turn]).getBoundingClientRect();x=d.left+d.width/2;y=d.bottom-8}
hand.style.left=(x-19)+'px';hand.style.top=y+'px';hand.hidden=false}
setInterval(()=>{const on=document.getElementById('game').classList.contains('on');let cpu=false,state='';
try{cpu=mode==='cpu';if(on&&G&&G.winner==null&&mine())state=G.turn+':'+G.rolled}catch(e){}
document.body.classList.toggle('hb-cpu',on&&cpu);
if(!state||document.hidden){n.hidden=true;hand.hidden=true;key='';return}
const now=Date.now();if(state!==key){key=state;since=now;last=0;n.hidden=true;hand.hidden=true;return}
if(now-since<4000)return;n.textContent=G.rolled?'Your turn! Move your token':'Your turn! Roll the dice';n.hidden=false;try{place()}catch(e){}
if(!cpu&&now-last>3500){last=now;meow()}},500);
})();
