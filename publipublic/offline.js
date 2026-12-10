/* HB Ludo — offline: local game, bots, start/leave/result */
let botI=null,humN=1,botN=1;
function offline(){openM(`<h2>Offline game</h2><p>People</p><div class="row" style="justify-content:center">${[1,2,3,4].map(n=>`<button class="ib" style="${n==humN?'border:2px solid #0ef':''}" onclick="setH(${n})">${n}</button>`).join('')}</div><p>Bots</p><div class="row" style="justify-content:center">${[0,1,2,3].map(n=>`<button class="ib" style="${n==botN?'border:2px solid #0ef':''}" onclick="setB(${n})">${n}</button>`).join('')}</div><p>${humN} ${humN>1?'people':'person'}${botN?' and '+botN+' bot'+(botN>1?'s':''):''}</p><button class="btn" onclick="closeM();startOff()">Start</button>`)}
function setH(n){humN=n;if(humN+botN>4)botN=4-humN;if(humN+botN<2)botN=1;offline()}
function setB(n){if(humN+n<2)return toast('Add at least one more player');botN=n;offline()}
function startOff(){const t=humN+botN,seats={2:[0,2],3:[0,1,2],4:[0,1,2,3]}[t],nm=[],ph=[];hum=seats.slice(0,humN);mode='cpu';
seats.forEach((s,i)=>{if(i<humN){nm[s]=i?('Player '+(i+1)):myName();ph[s]=i?'':photo}else{nm[s]='Bot '+CN[s];ph[s]=''}});
enter(seats,nm,ph,seats[0])}
function enter(seats,names,photos,m){mySeat=m;G={seats,t:[0,1,2,3].map(()=>[-1,-1,-1,-1]),turn:0,roll:6,rolled:false,sixes:0,winner:null,fin:[],start:Date.now(),names,photos};Q=[];busy=false;sent=false;ui.last='';show('game');fit();ui();clearInterval(botI);botI=setInterval(bot,600)}
function bot(){if(!G||G.winner!=null||busy||Q.length)return;if(mode!='cpu')return;const s=cur(G);if(hum.includes(s))return;
if(!G.rolled)act('roll');else{const k=pick(G);if(k!==undefined)act(k)}}
function askLeave(){openM('<h2>Leave game?</h2><p>Your progress will be lost.</p><button class="btn" onclick="leave()">Leave</button><button class="btn" onclick="closeM()">Stay</button>')}
function leave(){clearInterval(botI);G=null;Q=[];busy=false;sent=false;hum=[];try{ws&&ws.close()}catch(e){}ws=null;show('home');fit()}
function final(){if(!G)return;const s=G.winner;openM(`<h2>🏆 Winner</h2><p style="color:${C[s]};font-size:26px;font-weight:700">${esc(G.names[s])}</p>${G.fin.slice(1).map((o,i)=>`<p>${i+2}. <span style="color:${C[o]}">${esc(G.names[o])}</span></p>`).join('')}<button class="btn" onclick="closeM();leave()">Home</button>`)}
