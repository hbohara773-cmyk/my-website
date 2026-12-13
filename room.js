const ST=[0,13,26,39],SAFE=[0,8,13,21,26,34,39,47];
const abs=(s,p)=>(ST[s]+p)%52;
const cur=g=>g.seats[g.turn];
const mv=(g,s)=>[0,1,2,3].filter(k=>{const p=g.t[s][k];return p<0?g.roll==6:p+g.roll<=56});
function nextTurn(g){if(g.winner!=null)return;do g.turn=(g.turn+1)%g.seats.length;while(g.fin.includes(cur(g)));g.rolled=false;g.sixes=0}
function removeSeat(g,seat){
  if(g.winner!=null||seat===undefined||seat===null)return;
  const oldIndex=g.turn;
  const wasTurn=g.seats[oldIndex]==seat;
  g.seats=g.seats.filter(s=>s!==seat);
  g.fin=g.fin.filter(s=>s!==seat);
  if(g.seats.length==1){g.winner=g.seats[0];g.fin=[g.seats[0],...g.fin];g.rolled=false}
  else if(g.seats.length>0){
    if(wasTurn)g.turn=Math.min(oldIndex,g.seats.length-1);
    else if(g.seats.indexOf(g.seats[oldIndex])>=0)g.turn=g.seats.indexOf(g.seats[oldIndex]);
    else g.turn=Math.min(oldIndex,g.seats.length-1);
    g.rolled=false;g.sixes=0;
  }
}
function doRoll(g){
  const s=cur(g),v=1+Math.floor(Math.random()*6);
  g.roll=v;g.rolled=true;if(v==6)g.sixes++;
  const ms=mv(g,s);
  if(g.sixes==3||!ms.length){nextTurn(g);return[{e:'roll',s,v}]}
  if(new Set(ms.map(k=>g.t[s][k])).size==1){const ev=[{e:'roll',s,v}];ev.push(...doMove(g,ms[0]));return ev}
  return[{e:'roll',s,v}];
}
function doMove(g,k){
  const s=cur(g),r=g.roll,p0=g.t[s][k];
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

export class Room {
  constructor(state,env){this.state=state;this.env=env}
  async fetch(request){
    const url=new URL(request.url);
    if(url.pathname=='/init'){
      await this.state.storage.put('created',Date.now());
      await this.state.storage.setAlarm(Date.now()+7200000);
      return new Response('ok');
    }
    if(request.headers.get('Upgrade')!='websocket')return new Response('Expected WebSocket',{status:426});
    if(!(await this.state.storage.get('created')))return this.reject('notfound');
    const pid=url.searchParams.get('pid')||'';
    const name=((url.searchParams.get('name')||'').trim()||'Player').slice(0,14);
    const photo=(url.searchParams.get('photo')||'').slice(0,600);
    let players=(await this.state.storage.get('players'))||[];
    let g=(await this.state.storage.get('g'))||null;
    let p=players.find(x=>x.pid&&x.pid===pid);
    if(p){
      if(p.out)return this.reject('out');
      p.off=false;p.name=name;p.photo=photo;
    }
    else{
      if(g)return this.reject('started');
      if(players.length>=4)return this.reject('full');
      p={id:crypto.randomUUID().slice(0,8),pid,name,photo,seat:-1,off:false};
      players.push(p);
    }
    await this.state.storage.put('players',players);
    await this.state.storage.setAlarm(Date.now()+7200000);
    const hostPlayer=players.find(x=>!x.out)||players[0];
    const host=hostPlayer&&hostPlayer.id;
    const pair=new WebSocketPair(),[client,server]=Object.values(pair);
    this.state.acceptWebSocket(server);
    server.serializeAttachment({id:p.id,mutes:[]});
    server.send(JSON.stringify({a:'welcome',id:p.id,players,host,g}));
    if(g)server.send(JSON.stringify({a:'state',g,ev:[]}));
    this.broadcast({a:'lobby',players,host},server);
    return new Response(null,{status:101,webSocket:client});
  }
  reject(reason){
    const pair=new WebSocketPair(),[client,server]=Object.values(pair);
    this.state.acceptWebSocket(server);
    server.send(JSON.stringify({a:reason}));
    server.close(1000,reason);
    return new Response(null,{status:101,webSocket:client});
  }
  async webSocketMessage(ws,raw){
    if(typeof raw!='string'){
      const from=(ws.deserializeAttachment()||{}).id;
      for(const s of this.state.getWebSockets()){
        if(s===ws)continue;
        const a=s.deserializeAttachment()||{};
        if(a.mutes&&a.mutes.indexOf(from)>=0)continue;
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
    if(d.a=='ping'){try{ws.send(JSON.stringify({a:'pong',t:d.t}))}catch{}return}
    let players=(await this.state.storage.get('players'))||[];
    let g=(await this.state.storage.get('g'))||null;
    const hostPlayer=players.find(x=>!x.out)||players[0];
    const host=hostPlayer&&hostPlayer.id;
    if(d.a=='leave'){
      const p=players.find(x=>x.id===id);
      if(p){
        p.out=true;p.off=true;
        await this.state.storage.put('players',players);
        const active=players.filter(x=>!x.out);
        const nextHost=active[0];
        if(nextHost)this.broadcast({a:'lobby',players,host:nextHost.id});
        if(g&&g.winner==null){
          removeSeat(g,p.seat);
          g.seq=(g.seq||0)+1;
          await this.state.storage.put('g',g);
          this.broadcast({a:'state',g,ev:[{e:'out',s:p.seat,why:'leave'}]});
        }
      }
      try{ws.close(1000,'leave')}catch{}
      return;
    }
    if(d.a=='start'){
      if(id!==host||g)return;
      const active=players.filter(p=>!p.out);
      const sm={2:[0,2],3:[0,1,2],4:[0,1,2,3]}[active.length];
      if(!sm)return;
      active.forEach((p,i)=>p.seat=sm[i]);
      players.forEach(p=>{if(p.out)p.seat=-1});
      await this.state.storage.put('players',players);
      const nm=[],ph=[];
      active.forEach(p=>{nm[p.seat]=p.name;ph[p.seat]=p.photo});
      g={seats:sm.slice(),t:[0,1,2,3].map(()=>[-1,-1,-1,-1]),turn:0,roll:6,rolled:false,sixes:0,winner:null,fin:[],miss:[0,0,0,0],start:Date.now(),seq:0,names:nm,photos:ph};
      await this.state.storage.put('g',g);
      this.broadcast({a:'state',g,ev:[]});
      return;
    }
    if(d.a=='act'||d.a=='roll'||d.a=='move'){
      if(!g||g.winner!=null)return;
      const me=players.find(p=>p.id===id);
      if(!me||me.seat!==cur(g))return;
      let ev;
      const action=d.a=='act'?d.act:(d.a=='roll'?d.a:d.k);
      if(action=='roll'){if(g.rolled)return;ev=doRoll(g)}
      else{const ms=mv(g,cur(g));if(!g.rolled||!ms.includes(action))return;ev=doMove(g,action)}
      await this.state.storage.put('g',g);
      this.broadcast({a:'state',g,ev});
    }
  }
  async webSocketClose(ws){
    const att=ws.deserializeAttachment()||{},id=att.id;
    if(!id)return;
    let players=(await this.state.storage.get('players'))||[];
    const p=players.find(x=>x.id===id);
    if(!p)return;
    if(p.out)return;
    p.off=true;
    let g=(await this.state.storage.get('g'))||null;
    if(g&&g.winner==null&&cur(g)===p.seat)nextTurn(g);
    await this.state.storage.put('players',players);
    if(g)await this.state.storage.put('g',g);
    const active=players.filter(x=>!x.out);
    const host=active[0]&&active[0].id;
    this.broadcast({a:'lobby',players,host});
    if(g)this.broadcast({a:'state',g,ev:[]});
  }
  async webSocketError(ws){try{ws.close(1011,'error')}catch{}}
  async alarm(){await this.state.storage.deleteAll()}
  broadcast(msg,except){
    const s=JSON.stringify(msg);
    for(const ws of this.state.getWebSockets()){
      if(ws===except)continue;
      try{ws.send(s)}catch{}
    }
  }
}
