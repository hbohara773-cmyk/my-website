/* HB Ludo — online: WebSocket room, lobby, turn sync */
function send(o){if(!ws||ws.readyState!=1)return;
if(o.t=='act'){ws.send(JSON.stringify({a:'act',o:o.a=='roll'?{a:'roll'}:{a:'mv',k:o.a}}));return}
ws.send(JSON.stringify(o))}
function connect(c){try{ws&&ws.close()}catch(e){}
const q='?name='+encodeURIComponent(myName())+'&photo='+encodeURIComponent(photo||'');
ws=new WebSocket((location.protocol=='https:'?'wss://':'ws://')+location.host+'/ws/'+c+q);
ws.onmessage=e=>{if(typeof e.data!='string')return;let d;try{d=JSON.parse(e.data)}catch(err){return}onMsg(d)};
ws.onclose=()=>{if(G&&G.winner==null)toast('Connection lost')};
clearInterval(pid);pid=setInterval(()=>{if(ws&&ws.readyState==1)ws.send(JSON.stringify({a:'ping',t:Date.now()}))},4000)}
function onMsg(d){
if(d.a=='welcome'){myId=d.id;players=d.players;host=d.host;show('lobby');lobby()}
else if(d.a=='lobby'){players=d.players;host=d.host;if($('#lobby').classList.contains('on'))lobby()}
else if(d.a=='start'){begin(d.players)}
else if(d.a=='act'){
if(myId==host){let seat=-1;players.forEach(p=>{if(p.id==d.from)seat=p.seat});if(seat>=0)hostAct(d.o,seat)}
else if(d.o&&d.o.a=='ev'){Q.push(...d.o.ev);pump()}}
else if(d.a=='left'){const gone=players.find(p=>p.id==d.id);players=d.players;host=d.host;if(!G){lobby();return}if(gone)dropSeat(gone.seat);toast(d.name+' left')}
else if(d.a=='pong'){lastPong=Date.now()-d.t}
else if(d.a=='full'){toast('Room is full');leave()}
else if(d.a=='notfound'){toast('Room not found');leave()}}
function hostAct(o,seat){if(!G||G.winner!=null||busy||Q.length)return;if(seat!==cur(G))return;
let ev;if(o.a=='roll'){if(G.rolled)return;ev=roll(G)}
else{const ms=mv(G,cur(G));if(!G.rolled||!ms.includes(o.k))return;ev=[move(G,o.k)]}
send({a:'act',o:{a:'ev',ev}});Q.push(...ev);pump()}
function dropSeat(s){if(!G)return;const i=G.seats.indexOf(s);if(i<0)return;G.seats.splice(i,1);if(G.turn>i)G.turn--;if(G.turn>=G.seats.length)G.turn=0;G.fin=G.fin.filter(x=>x!==s);
if(G.seats.length<=1){if(G.seats.length==1){G.winner=G.seats[0];G.fin=[G.seats[0]];ui();setTimeout(final,300)}else leave();return}
G.rolled=false;G.sixes=0;ui()}
function lobby(){$('#rc').textContent=code;const l=$('#pl');if(l)l.innerHTML=players.map((p,i)=>`<div class="row"><span style="color:${C[p.seat]||'#fff'}">${esc(p.name)}${p.id==myId?' (You)':''}</span>${i==0?'<b style="margin-left:auto">Host</b>':''}</div>`).join('');const sb=$('#sb');if(sb)sb.style.display=myId==host?'':'none'}
function begin(pl){players=pl;const nm=[],ph=[];pl.forEach(p=>{nm[p.seat]=p.name;ph[p.seat]=p.photo});const m2=pl.find(p=>p.id==myId);mode='on';enter(pl.map(p=>p.seat).sort((a,b)=>a-b),nm,ph,m2?m2.seat:0);voice()}
function createRoom(){mode='on';fetch('/api/room',{method:'POST'}).then(r=>r.json()).then(j=>{if(!j.code)throw 0;code=j.code;connect(j.code)}).catch(()=>toast('Could not create room'))}
function joinRoom(){const v=($('#jc').value||'').trim().toUpperCase();if(!/^HB[A-Z0-9]{4}$/.test(v))return toast('Enter a 6-character code');code=v;mode='on';connect(v)}
