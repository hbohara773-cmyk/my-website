import{botPlayers,bestMove,botReaction,botReply}from'./bot.js';
const ST=[0,13,26,39],SAFE=[0,8,13,21,26,34,39,47];
const ALPHABET='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const ROOM_LIFE=300000; // 5 minutes to start the game
// Quick Match starts 2-3.5s after the first player (at once when 4 real players are waiting)
const matchWait=()=>2000+Math.floor(Math.random()*1500);
const abs=(s,p)=>(ST[s]+p)%52;
const cur=g=>g.seats[g.turn];
const pub=ps=>ps.map(({pid,bot,talk,...r})=>r); // bot flag stays on the server
const humans=ps=>ps.filter(p=>!p.out&&!p.bot);
const hostOf=ps=>(humans(ps)[0]||ps[0]||{}).id;
// Quick Match: fill the empty places (up to 4) with computer players. Never without a real player.
function makeOnlineGame(players,real){
  if(!real.length)return null;
  for(let i=players.length-1;i>=0;i--)if(players[i].bot)players.splice(i,1);
  const bots=botPlayers(Math.max(0,4-real.length),players.map(p=>p.name));
  players.push(...bots);
  const order=[...real,...bots];
  for(let i=order.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[order[i],order[j]]=[order[j],order[i]]}
  return makeGame(order);
}
const mv=(g,s)=>[0,1,2,3].filter(k=>{const p=g.t[s][k];return p<0?g.roll==6:p+g.roll<=56});
function nextTurn(g){if(g.winner!=null||!g.seats.length)return;do g.turn=(g.turn+1)%g.seats.length;while(g.fin.includes(cur(g)));g.rolled=false;g.sixes=0}
function armTurn(g,now=Date.now()){
  if(g.winner!=null){g.deadline=0;g.phase='done';return}
  g.phase=g.rolled?'move':'roll';
  g.deadline=Math.ceil(now)+10000;
}
function statsFor(g,seat){g.stats=g.stats||[0,1,2,3].map(()=>({moves:0,captures:0,sixes:0}));return g.stats[seat]}
function makeGame(players){
  const seats={2:[0,2],3:[0,1,2],4:[0,1,2,3]}[players.length];
  if(!seats)return null;
  const names=[],photos=[];
  players.forEach((p,i)=>{p.seat=seats[i];names[p.seat]=p.name;photos[p.seat]=p.photo});
  const g={seats:seats.slice(),t:[0,1,2,3].map(()=>[-1,-1,-1,-1]),turn:0,roll:6,rolled:false,sixes:0,winner:null,fin:[],miss:[0,1,2,3].map(()=>0),stats:[0,1,2,3].map(()=>({moves:0,captures:0,sixes:0})),start:Date.now(),seq:0,names,photos};
  armTurn(g);
  return g;
}
function removeSeat(g,seat){
  if(g.winner!=null||seat===undefined||seat===null)return;
  const oldIndex=g.turn;
  const currentSeat=g.seats[oldIndex],wasTurn=currentSeat==seat;
  g.seats=g.seats.filter(s=>s!==seat);
  g.fin=g.fin.filter(s=>s!==seat);
  const stillPlaying=g.seats.filter(s=>!g.fin.includes(s));
  if(stillPlaying.length==1){g.winner=stillPlaying[0];g.fin=[stillPlaying[0],...g.fin.filter(s=>s!==stillPlaying[0])];g.rolled=false}
  else if(g.seats.length==1){g.winner=g.seats[0];g.fin=[g.seats[0],...g.fin];g.rolled=false}
  else if(g.seats.length>0){
    if(wasTurn)g.turn=Math.min(oldIndex,g.seats.length-1);
    else if(g.seats.indexOf(currentSeat)>=0)g.turn=g.seats.indexOf(currentSeat);
    else g.turn=Math.min(oldIndex,g.seats.length-1);
    g.rolled=false;g.sixes=0;
  }
}
// Fair start: with no token out, after 5 turns without a 6 the next roll is a 6
function openRule(g,s,v){const home=g.t[s].some(p=>p<0)&&g.t[s].every(p=>p<0||p>=56);g.dry=g.dry||{};if(home&&v!=6&&(g.dry[s]||0)>=5)v=6;g.dry[s]=home&&v!=6?(g.dry[s]||0)+1:0;return v}
function doRoll(g){
  const s=cur(g),v=openRule(g,s,1+Math.floor(Math.random()*6));
  if(v==6)statsFor(g,s).sixes++;
  g.roll=v;g.rolled=true;if(v==6)g.sixes++;
  const ms=mv(g,s);
  if(g.sixes==3||!ms.length){nextTurn(g);return[{e:'roll',s,v}]}
  if(new Set(ms.map(k=>g.t[s][k])).size==1){const ev=[{e:'roll',s,v}];ev.push(...doMove(g,ms[0]));return ev}
  return[{e:'roll',s,v}];
}
function doMove(g,k){
  const s=cur(g),r=g.roll,p0=g.t[s][k];
  const stats=statsFor(g,s);
  stats.moves++;
  const at=(o,j)=>{const q=g.t[o][j];return q>=0&&q<=50?abs(o,q):-1};
  let lone=null;
  if(p0>=0&&p0<=50&&!SAFE.includes(abs(s,p0))){
    const a=abs(s,p0),m=[0,1,2,3].filter(j=>j!=k&&at(s,j)==a);
    if(m.length==1&&g.seats.some(o=>o!=s&&[0,1,2,3].filter(j=>at(o,j)==a).length>=2))lone=m[0];
  }
  const p=g.t[s][k]=p0<0?0:p0+r,cap=[];
  if(p<=50&&!SAFE.includes(abs(s,p)))for(const o of g.seats){
    if(o==s)continue;
    const js=[0,1,2,3].filter(j=>at(o,j)==abs(s,p));
    if(js.length==1)cap.push([o,js[0],g.t[o][js[0]]]);
  }
  if(lone!=null)cap.push([s,lone,g.t[s][lone]]);
  stats.captures+=cap.filter(c=>c[0]!==s).length;
  cap.forEach(([o,j])=>g.t[o][j]=-1);
  const extra=r==6||p==56||cap.some(c=>c[0]!=s);
  if(g.t[s].every(q=>q==56)){
    g.fin.push(s);
    if(g.fin.length>=g.seats.length-1){g.seats.forEach(o=>g.fin.includes(o)||g.fin.push(o));g.winner=g.fin[0]}
    else nextTurn(g);
  }else if(extra){g.rolled=false;if(r!=6)g.sixes=0}
  else nextTurn(g);
  return[{e:'move',s,k,r,p0,cap,p}];
}
function chooseBotMove(g){
  const s=cur(g),options=[];
  for(const k of mv(g,s)){
    const q=JSON.parse(JSON.stringify(g)),ev=doMove(q,k)[0],p=q.t[s][k];
    const captures=ev.cap.filter(c=>c[0]!==s).length,own=ev.cap.length-captures;
    options.push({k,score:(p-Math.max(0,ev.p0))+captures*24-own*40+(p==56?1000:0)});
  }
  options.sort((a,b)=>b.score-a.score);
  return options.length?options[0].k:null;
}

export class Room {
  constructor(state,env){this.state=state;this.env=env}
  async fetch(request){
    const url=new URL(request.url);
    if(url.pathname=='/_match'||url.pathname=='/match')return this.joinMatchmaking(request,url);
    // Room info for the invite page (state, host name, players, expiry)
    if(url.pathname=='/info'){
      const st=this.state.storage;
      const J=o=>new Response(JSON.stringify(o),{headers:{'content-type':'application/json','cache-control':'no-store'}});
      if(!(await st.get('created')))return J({state:'notfound'});
      const pl=((await st.get('players'))||[]).filter(x=>!x.out);
      const gm=await st.get('g');
      const exp=(await st.get('expiresAt'))||0;
      let state='open';
      if(gm)state='started';
      else if((await st.get('expired'))||(exp&&Date.now()>=exp))state='expired';
      else if(pl.length>=4)state='full';
      return J({state,host:pl[0]?pl[0].name:'A friend',players:pl.length,expiresAt:exp,serverNow:Date.now()});
    }
    if(url.pathname=='/init'){
      if(await this.state.storage.get('created'))return new Response('Room already exists',{status:409});
      await this.state.storage.put('created',Date.now());
      const auto=new URLSearchParams(url.search);
      if(auto.get('auto')=='1'){
        await this.state.storage.put('online',true);
        await this.state.storage.put('autoMatch',{players:Math.max(1,Math.min(4,Number(auto.get('players'))||4)),firstJoined:0});
        await this.state.storage.setAlarm(Date.now()+7200000);
      }else{
        // Friends room: must start within 5 minutes
        const exp=Date.now()+ROOM_LIFE;
        await this.state.storage.put('expiresAt',exp);
        await this.state.storage.setAlarm(exp);
      }
      return new Response('ok');
    }
    if(request.headers.get('Upgrade')!='websocket')return new Response('Expected WebSocket',{status:426});
    if(!(await this.state.storage.get('created')))return this.reject('notfound');
    const exp0=(await this.state.storage.get('expiresAt'))||0;
    if(exp0&&!(await this.state.storage.get('g'))&&(await this.state.storage.get('expired')||Date.now()>=exp0))return this.reject('expired');
    const pid=url.searchParams.get('pid')||'';
    const name=((url.searchParams.get('name')||'').trim()||'Player').slice(0,14);
    const photoRaw=(url.searchParams.get('photo')||'').slice(0,600);
    const photo=/^https:\/\/[a-z0-9-]+\.googleusercontent\.com\/[^\s"'<>\\]*$/i.test(photoRaw)?photoRaw:'';
    let players=(await this.state.storage.get('players'))||[];
    let g=(await this.state.storage.get('g'))||null;
    let p=players.find(x=>x.pid&&x.pid===pid);
    if(p){
      if(p.out)return this.reject('out');
      p.off=false;p.name=name;p.photo=photo;
    }
    else{
      if(g)return this.reject('started');
      if(players.filter(x=>!x.out).length>=4)return this.reject('full');
      p={id:crypto.randomUUID().slice(0,8),pid,name,photo,seat:-1,off:false};
      players.push(p);
    }
    await this.state.storage.put('players',players);
    await this.state.storage.setAlarm(exp0&&!g?exp0:Date.now()+7200000);
    if(g&&g.winner==null&&p.seat>=0){
      g.miss=g.miss||[0,0,0,0];g.miss[p.seat]=0;
      if(cur(g)===p.seat)armTurn(g);
      await this.state.storage.put('g',g);
      await this.schedule(g,players);
    }
    const auto=await this.state.storage.get('autoMatch');
    let newlyStarted=false;
    const expected=auto&&(typeof auto=='number'?auto:auto.players);
    if(auto&&!g&&players.filter(x=>!x.out&&!x.off).length>=expected){
      g=makeOnlineGame(players,players.filter(x=>!x.out&&!x.off&&!x.bot));
      newlyStarted=Boolean(g);
      if(g){await this.state.storage.delete('autoMatch');await this.state.storage.put('players',players);await this.state.storage.put('g',g);await this.schedule(g,players)}
    }else if(auto&&!g){
      auto.firstJoined=auto.firstJoined||Date.now();
      await this.state.storage.put('autoMatch',auto);
      await this.state.storage.setAlarm(auto.firstJoined+2500);
    }
    const host=hostOf(players);
    const pair=new WebSocketPair(),[client,server]=Object.values(pair);
    this.state.acceptWebSocket(server);
    server.serializeAttachment({id:p.id,mutes:[]});
    server.send(JSON.stringify({a:'welcome',id:p.id,players:pub(players),host,g,expiresAt:g?0:exp0,serverNow:Date.now()}));
    if(g)server.send(JSON.stringify({a:'state',g,ev:[],serverNow:Date.now()}));
    else if(auto)server.send(JSON.stringify({a:'waiting',reason:'Starting the match…'}));
    this.broadcast({a:'lobby',players:pub(players),host},server);
    if(newlyStarted)this.broadcast({a:'state',g,ev:[],serverNow:Date.now()},server);
    return new Response(null,{status:101,webSocket:client});
  }
  async joinMatchmaking(request,url){
    if(request.headers.get('Upgrade')!='websocket')return new Response('Expected WebSocket',{status:426});
    await this.state.storage.put('matchmaker',true);
    const pid=url.searchParams.get('pid')||crypto.randomUUID();
    const name=((url.searchParams.get('name')||'Player').trim()||'Player').slice(0,14);
    const pair=new WebSocketPair(),[client,server]=Object.values(pair),id=crypto.randomUUID();
    this.state.acceptWebSocket(server);
    server.serializeAttachment({matchmaking:true,id,pid});
    let queue=(await this.state.storage.get('queue'))||[];
    queue=queue.filter(q=>this.state.getWebSockets().some(s=>(s.deserializeAttachment()||{}).id===q.id));
    const previous=queue.find(q=>q.pid===pid);
    if(previous){
      const old=this.state.getWebSockets().find(s=>(s.deserializeAttachment()||{}).id===previous.id);
      if(old)try{old.close(1000,'reconnected')}catch{}
      queue=queue.filter(q=>q.pid!==pid);
    }
    queue.push({id,pid,name,startAt:previous&&previous.startAt?previous.startAt:Date.now()+matchWait()});
    await this.state.storage.put('queue',queue);
    await this.broadcastQueue(queue);
    await this.assignFullMatches();
    await this.armQueue();
    return new Response(null,{status:101,webSocket:client});
  }
  async broadcastQueue(queue){
    const now=Date.now(),remaining=queue.length?Math.max(0,(queue[0].startAt||now)-now):0;
    const body=JSON.stringify({a:'queue',players:queue.length,remaining,serverNow:now});
    const queued=new Set(queue.map(q=>q.id));
    for(const ws of this.state.getWebSockets()){
      const att=ws.deserializeAttachment()||{};
      if(!att.matchmaking||!queued.has(att.id))continue;
      try{ws.send(body)}catch{}
    }
  }
  // one alarm helper: whole milliseconds, always in the future
  async arm(t){await this.state.storage.setAlarm(Math.max(Date.now()+50,Math.ceil(t)))}
  async armQueue(){
    const queue=(await this.state.storage.get('queue'))||[];
    if(queue.length)await this.arm(queue[0].startAt||Date.now());
  }
  // take players out of the queue BEFORE creating the room, so a player who joins meanwhile is not lost
  async startGroup(size){
    const queue=(await this.state.storage.get('queue'))||[];
    const group=queue.splice(0,size);
    await this.state.storage.put('queue',queue);
    if(!group.length)return false;
    if(await this.assignMatch(group))return true;
    const later=(await this.state.storage.get('queue'))||[];
    group.forEach(q=>q.startAt=Date.now()+1500);
    await this.state.storage.put('queue',[...group,...later]);
    return false;
  }
  async assignFullMatches(){
    while(((await this.state.storage.get('queue'))||[]).length>=4){
      if(!await this.startGroup(4))break;
    }
    await this.broadcastQueue((await this.state.storage.get('queue'))||[]);
  }
  async assignMatch(group){
    group=group.filter(q=>this.state.getWebSockets().some(s=>(s.deserializeAttachment()||{}).id===q.id));
    if(group.length<1)return false;
    let code,ready=false;
    for(let i=0;i<5;i++){
      const s='HB'+Array.from({length:4},()=>ALPHABET[Math.random()*ALPHABET.length|0]).join('');
      const stub=this.env.ROOM.get(this.env.ROOM.idFromName(s));
      const res=await stub.fetch(`https://room/init?auto=1&players=${group.length}`,{method:'POST'});
      if(res.ok){code=s;ready=true;break}
    }
    if(!ready)return false;
    for(const q of group){
      const ws=this.state.getWebSockets().find(s=>(s.deserializeAttachment()||{}).id===q.id);
      if(ws)try{ws.send(JSON.stringify({a:'matched',code}))}catch{}
    }
    return true;
  }
  reject(reason){
    const pair=new WebSocketPair(),[client,server]=Object.values(pair);
    this.state.acceptWebSocket(server);
    server.send(JSON.stringify({a:reason}));
    server.close(1000,reason);
    return new Response(null,{status:101,webSocket:client});
  }
  async webSocketMessage(ws,raw){
    if((typeof raw=='string'?raw.length:raw.byteLength)>(typeof raw=='string'?2000:8000))return;
    if(typeof raw!='string'){
      const sender=ws.deserializeAttachment()||{};
      if(sender.matchmaking)return;
      const from=sender.id;
      for(const s of this.state.getWebSockets()){
        if(s===ws)continue;
        const a=s.deserializeAttachment()||{};
        if(a.matchmaking||a.mutes&&a.mutes.indexOf(from)>=0)continue;
        try{s.send(raw)}catch{}
      }
      return;
    }
    let d;try{d=JSON.parse(raw)}catch{return}
    const att=ws.deserializeAttachment()||{},id=att.id;
    if(!id)return;
    if(d.a=='mute'){
      const m=att.mutes||[],i=m.indexOf(d.id);
      if(d.on){if(i<0)m.push(d.id)}else if(i>=0)m.splice(i,1);
      ws.serializeAttachment({id,mutes:m});
      return;
    }
    if(d.a=='ping'){try{ws.send(JSON.stringify({a:'pong',t:d.t}))}catch{}await this.watchdog();return}
    if(att.matchmaking){
      if(d.a=='cancel'){
        const queue=(await this.state.storage.get('queue')||[]).filter(q=>q.id!==att.id);
        await this.state.storage.put('queue',queue);
        await this.broadcastQueue(queue);
        try{ws.close(1000,'cancelled')}catch{}
      }
      return;
    }
    if(d.a=='chat'){
      const now=Date.now();
      if(att.lastChat&&now-att.lastChat<1500)return;
      const k=d.k,i=d.i;
      if(!((k=='e'&&Number.isInteger(i)&&i>=0&&i<12)||(k=='m'&&Number.isInteger(i)&&i>=0&&i<8)))return;
      const p=((await this.state.storage.get('players'))||[]).find(x=>x.id===id);
      if(!p||p.out||p.seat<0||p.seat>3)return;
      ws.serializeAttachment({...att,lastChat:now});
      this.broadcast({a:'chat',c:['red','green','yellow','blue'][p.seat],k,i},ws);
      const game=await this.state.storage.get('g');
      if(game){
        const all=(await this.state.storage.get('players'))||[];
        this.say(botReply(k,i,all.filter(x=>x.bot&&!x.out&&game.seats.includes(x.seat))));
      }
      return;
    }
    if(d.a=='speaking'){
      const p=(await this.state.storage.get('players')||[]).find(x=>x.id===id);
      if(p&&!p.out)this.broadcast({a:'speaking',seat:p.seat,on:Boolean(d.on)},ws);
      return;
    }
    let players=(await this.state.storage.get('players'))||[];
    let g=(await this.state.storage.get('g'))||null;
    const host=hostOf(players);
    if(d.a=='leave'){
      const p=players.find(x=>x.id===id);
      if(p){
        p.out=true;p.off=true;
        await this.state.storage.put('players',players);
        if(players.some(x=>!x.out))this.broadcast({a:'lobby',players:pub(players),host:hostOf(players)});
        if(g&&g.winner==null){
          const wasTurn=cur(g)===p.seat;
          removeSeat(g,p.seat);
          g.seq=(g.seq||0)+1;
          if(wasTurn)armTurn(g);
          await this.state.storage.put('g',g);
          await this.schedule(g,players);
          this.broadcast({a:'state',g,ev:[{e:'out',s:p.seat,why:'leave'}],serverNow:Date.now()});
        }
      }
      try{ws.close(1000,'leave')}catch{}
      return;
    }
    if(d.a=='start'){
      if(id!==host||g)return;
      const expS=(await this.state.storage.get('expiresAt'))||0;
      if(expS&&Date.now()>=expS){this.broadcast({a:'expired'});return}
      let active=players.filter(p=>!p.out);
      const online=await this.state.storage.get('online');
      const nextGame=online?makeOnlineGame(players,humans(players)):makeGame(active);
      if(!nextGame)return;
      active=players.filter(p=>!p.out);
      active.forEach(p=>{p.off=false});
      players.forEach(p=>{if(p.out)p.seat=-1});
      await this.state.storage.put('players',players);
      g=nextGame;
      await this.state.storage.put('g',g);
      await this.schedule(g,players);
      // send the new seats first, so every player knows their own turn
      this.broadcast({a:'lobby',players:pub(players),host});
      this.broadcast({a:'state',g,ev:[],serverNow:Date.now()});
      return;
    }
    if(d.a=='act'||d.a=='roll'||d.a=='move'){
      if(!g||g.winner!=null)return;
      if(g.deadline&&Date.now()>=g.deadline){await this.alarm();return}
      const me=players.find(p=>p.id===id);
      if(!me||me.seat!==cur(g))return;
      const currentSeat=cur(g);
      let ev;
      const action=d.a=='act'?d.act:(d.a=='roll'?d.a:d.k);
      if(action=='roll'){if(g.rolled)return;ev=doRoll(g)}
      else{const ms=mv(g,cur(g));if(!g.rolled||!ms.includes(action))return;ev=doMove(g,action)}
      g.miss=g.miss||[0,0,0,0];g.miss[currentSeat]=0;
      g.seq=(g.seq||0)+1;
      armTurn(g);
      await this.state.storage.put('g',g);
      await this.schedule(g,players,ev);
      this.broadcast({a:'state',g,ev,serverNow:Date.now()});
      this.say(botReaction(g,ev,players.filter(x=>x.bot&&!x.out)));
    }
  }
  async webSocketClose(ws){
    const att=ws.deserializeAttachment()||{},id=att.id;
    if(att.matchmaking){
      const queue=(await this.state.storage.get('queue')||[]).filter(q=>q.id!==id);
      await this.state.storage.put('queue',queue);
      await this.broadcastQueue(queue);
      await this.armQueue();
      return;
    }
    if(!id)return;
    let players=(await this.state.storage.get('players'))||[];
    const p=players.find(x=>x.id===id);
    if(!p)return;
    if(p.out)return;
    if(this.state.getWebSockets().some(s=>(s.deserializeAttachment()||{}).id===id))return;
    p.off=true;
    const g=(await this.state.storage.get('g'))||null;
    await this.state.storage.put('players',players);
    if(g&&p.seat>=0)this.broadcast({a:'speaking',seat:p.seat,on:false});
    this.broadcast({a:'lobby',players:pub(players),host:hostOf(players)});
    if(g)this.broadcast({a:'state',g,ev:[],serverNow:Date.now()});
  }
  async webSocketError(ws){try{ws.close(1011,'error')}catch{}}
  async alarm(){
    if(this.running)return;
    this.running=true;
    try{await this.tick()}
    catch(err){console.error('alarm failed',err);await this.arm(Date.now()+1000)} // never let the game die
    finally{this.running=false}
  }
  // backup: if an alarm was lost, the next ping from a player restarts the game
  async watchdog(){
    const st=this.state.storage,now=Date.now();
    if(await st.get('matchmaker')){
      const q=(await st.get('queue'))||[];
      if(q.length&&now>(q[0].startAt||0)+1000)await this.alarm();
      return;
    }
    const g=await st.get('g');
    if(!g||g.winner!=null||!g.deadline)return;
    const players=(await st.get('players'))||[];
    const bot=players.some(x=>x.bot&&!x.out&&x.seat===cur(g));
    const due=bot?(await st.get('botAt'))||0:g.deadline;
    if(now>due+1500)await this.alarm();
  }
  async tick(){
    if(await this.state.storage.get('matchmaker')){
      const open=new Set(this.state.getWebSockets().map(s=>(s.deserializeAttachment()||{}).id));
      const queue=((await this.state.storage.get('queue'))||[]).filter(q=>open.has(q.id));
      await this.state.storage.put('queue',queue);
      await this.assignFullMatches();
      const rest=(await this.state.storage.get('queue'))||[];
      if(rest.length&&(rest[0].startAt||0)-Date.now()<=30)await this.startGroup(4);
      await this.broadcastQueue((await this.state.storage.get('queue'))||[]);
      await this.armQueue();
      return;
    }
    let g=(await this.state.storage.get('g'))||null;
    const auto=await this.state.storage.get('autoMatch');
    // Friends room that was never started: expire after 5 minutes
    const expAt=await this.state.storage.get('expiresAt');
    if(!g&&!auto&&expAt){
      const nowE=Date.now();
      if(await this.state.storage.get('expired')){await this.state.storage.deleteAll();return}
      if(nowE<expAt){await this.state.storage.setAlarm(expAt);return}
      await this.state.storage.put('expired',true);
      this.broadcast({a:'expired'});
      for(const w of this.state.getWebSockets())try{w.close(1000,'expired')}catch{}
      await this.state.storage.setAlarm(nowE+600000);
      return;
    }
    if(!g&&auto){
      const players=(await this.state.storage.get('players'))||[];
      const sockets=this.state.getWebSockets();
      const active=players.filter(p=>!p.out&&!p.off&&sockets.some(s=>(s.deserializeAttachment()||{}).id===p.id));
      const real=active.filter(p=>!p.bot);
      if(real.length){
        g=makeOnlineGame(players,real);
        await this.state.storage.delete('autoMatch');
        await this.state.storage.put('players',players);
        await this.state.storage.put('g',g);
        await this.schedule(g,players);
        this.broadcast({a:'lobby',players:pub(players),host:hostOf(players)});
        this.broadcast({a:'state',g,ev:[],serverNow:Date.now()});
      }else{
        // no real player connected: no bot game
        if(Date.now()-(auto.firstJoined||0)>60000)await this.state.storage.delete('autoMatch');
        else await this.arm(Date.now()+2000);
      }
      return;
    }
    if(!g||g.winner!=null||!g.deadline)return;
    const now=Date.now();
    const seat=cur(g),players=(await this.state.storage.get('players'))||[];
    if(players.some(x=>x.bot)){
      if(!humans(players).length)return; // every real player is gone: bots stop
      if(players.some(x=>x.bot&&!x.out&&x.seat===seat)){
        const at=(await this.state.storage.get('botAt'))||0;
        if(at-now>30){await this.arm(at);return}
        let ev=[];
        if(!g.rolled)ev=doRoll(g);
        else{
          let k=null;
          try{k=bestMove(g,doMove)}catch(err){console.error('bestMove',err)}
          if(k===null)k=chooseBotMove(g);
          if(k===null)nextTurn(g);else ev=doMove(g,k);
        }
        g.seq=(g.seq||0)+1;
        armTurn(g,now);
        await this.state.storage.put('g',g);
        await this.schedule(g,players,ev);
        this.broadcast({a:'state',g,ev,serverNow:Date.now()});
        this.say(botReaction(g,ev,players.filter(x=>x.bot&&!x.out)));
        return;
      }
    }
    if(g.deadline-now>30){await this.arm(g.deadline);return}
    g.miss=g.miss||[0,0,0,0];
    g.miss[seat]=(g.miss[seat]||0)+1;
    const p=players.find(x=>x.seat===seat&&!x.out);
    const ev=[{e:'miss',s:seat,why:'time',count:g.miss[seat]}];
    if(g.miss[seat]>=4){
      if(p){p.out=true;p.off=true}
      removeSeat(g,seat);
      ev.push({e:'out',s:seat,why:'time'});
    }else{
      if(g.phase==='roll'){
        ev.push(...doRoll(g));
        if(g.winner==null&&cur(g)===seat&&g.rolled){
          const k=chooseBotMove(g);
          if(k!==null)ev.push(...doMove(g,k));
        }
      }else{
        const k=chooseBotMove(g);
        if(k!==null)ev.push(...doMove(g,k));
        else nextTurn(g);
      }
    }
    if(g.winner==null&&players.some(x=>x.bot)&&!humans(players).some(x=>g.seats.includes(x.seat))){
      const score=s=>g.t[s].reduce((a,q)=>a+Math.max(0,q),0);
      const rank=g.seats.filter(s=>!g.fin.includes(s)).sort((a,b)=>score(b)-score(a));
      g.fin.push(...rank);g.winner=g.fin[0];
    }
    g.seq=(g.seq||0)+1;
    armTurn(g,now);
    await this.state.storage.put('players',players);
    await this.state.storage.put('g',g);
    this.broadcast({a:'lobby',players:pub(players),host:hostOf(players)});
    await this.schedule(g,players,ev);
    this.broadcast({a:'state',g,ev,serverNow:Date.now()});
  }
  // one alarm per room: a short "thinking" delay for a bot, the 10s timer for a real player
  async schedule(g,players,ev=[]){
    const st=this.state.storage;
    const bots=players.some(x=>x.bot);
    if(g.winner!=null||!g.deadline||(bots&&!humans(players).length)){await st.deleteAlarm();return}
    if(!players.some(x=>x.bot&&!x.out&&x.seat===cur(g))){await this.arm(g.deadline);return}
    // short "human" pause, after the previous animation has finished on the players' screens
    let wait=g.rolled?250+Math.random()*350:350+Math.random()*500;
    if(!g.seq)wait+=900; // first turn: let the board open
    for(const x of ev){
      if(x.e==='roll')wait+=650;
      if(x.e==='move')wait+=(x.p0<0?300:x.r*160)+(x.cap.length?1300:0);
    }
    const at=Math.ceil(Date.now()+Math.min(wait,5000));
    await st.put('botAt',at);
    await this.arm(at);
  }
  say(r){
    if(!r)return;
    const now=Date.now();this.botSaid=this.botSaid||{};
    if(now-(this.botSaid[r.bot.id]||0)<15000)return;
    this.botSaid[r.bot.id]=now;
    setTimeout(()=>this.broadcast({a:'chat',c:['red','green','yellow','blue'][r.bot.seat],k:r.k,i:r.i}),1200+Math.random()*2200);
  }
  broadcast(msg,except){
    const s=JSON.stringify(msg);
    for(const ws of this.state.getWebSockets()){
      if(ws===except)continue;
      try{ws.send(s)}catch{}
    }
  }
}
