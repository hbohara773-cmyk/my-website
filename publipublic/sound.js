// sound
let ac;function audio(){try{ac=ac||new(window.AudioContext||webkitAudioContext)();if(ac.state!='running')ac.resume()}catch(e){}return ac}
function snd(t){const a=audio();if(!a)return;({dice:[300,420,260],step:[640],kill:[300,150],win:[523,659,784,1047],turn:[1175,1568],open:[392,523,784],safe:[988,1319,1568],home:[784,988,1175,1568,2093],out:[200,120]})[t].forEach((f,i)=>{const o=a.createOscillator(),g=a.createGain(),n=a.currentTime+i*.09;o.type=t=='open'||t=='safe'||t=='home'?'sine':'triangle';o.frequency.value=f;g.gain.setValueAtTime(.2,n);g.gain.exponentialRampToValueAtTime(.001,n+.12);o.connect(g).connect(a.destination);o.start(n);o.stop(n+.13)})}
document.addEventListener('click',audio,true);
