// HB Ludo — Quick Match computer players (server only, never sent to clients)
const ST=[0,13,26,39],SAFE=[0,8,13,21,26,34,39,47];
const abs=(s,p)=>(ST[s]+p)%52;
const rand=a=>a[Math.random()*a.length|0];

// ---------- names ----------
const FIRST=['Aayush','Bibek','Sujan','Prakash','Anish','Roshan','Sandip','Nabin','Kiran','Dipesh','Suman','Bikash','Rajan','Sagar','Manish','Anjali','Sushmita','Pooja','Asmita','Nisha','Srijana','Prerana','Sabina','Ritu','Kabita'];
const LAST=['Thapa','Shrestha','Gurung','Magar','Rai','KC','Karki','Tamang','Adhikari','Bista','Poudel','Limbu'];
const STYLE=[f=>f,f=>f+' '+rand(LAST),f=>f.toLowerCase(),f=>f+(10+(Math.random()*89|0)),f=>f+'_'+rand(LAST)];
export function botPlayers(count,taken){
  const used=new Set(taken.map(n=>n.toLowerCase().split(/[ _0-9]/)[0])),out=[];
  while(out.length<count){
    const f=rand(FIRST);
    if(used.has(f.toLowerCase()))continue;
    used.add(f.toLowerCase());
    out.push({id:crypto.randomUUID().slice(0,8),pid:'',name:rand(STYLE)(f).slice(0,14),photo:'',seat:-1,off:false,bot:true,talk:Math.random()});
  }
  return out;
}

// ---------- move choice: position value + look ahead at every opponent's reply ----------
const movable=(g,s)=>[0,1,2,3].filter(k=>{const p=g.t[s][k];return p<0?g.roll==6:p+g.roll<=56});
const copy=g=>({...g,t:g.t.map(a=>a.slice()),seats:g.seats.slice(),fin:g.fin.slice(),stats:undefined});
// chance (0..1) that the piece of seat s at progress p gets captured before it moves again
function danger(g,s,p){
  if(p<0||p>50)return 0;
  const target=abs(s,p);
  if(SAFE.includes(target)||g.t[s].filter(v=>v>=0&&v<=50&&abs(s,v)==target).length>1)return 0;
  let safe=1;
  for(const o of g.seats){
    if(o==s||g.fin.includes(o))continue;
    const dice=new Set();let far=false;
    for(const v of g.t[o]){
      if(v<0){const d=(target-ST[o]+52)%52;if(d>=1&&d<=6)far=true;continue}
      if(v>50)continue;
      const d=(target-abs(o,v)+52)%52;
      if(d>=1&&v+d<=50){if(d<=6)dice.add(d);else if(d<=12)far=true}
    }
    safe*=1-Math.min(1,dice.size/6+(far?.07:0));
  }
  return 1-safe;
}
const worth=p=>p<0?0:p==56?1100:130+p*7+(p>50?220:0);
function seatValue(g,s){
  let v=0;const squares={};
  for(const p of g.t[s]){
    v+=worth(p);
    if(p<0||p>50)continue;
    const a=abs(s,p);squares[a]=(squares[a]||0)+1;
    if(SAFE.includes(a))v+=35;
    v-=danger(g,s,p)*(worth(p)*.8+60);
  }
  for(const a in squares)if(squares[a]>1)v+=40;
  return v;
}
function value(g,s){
  const others=g.seats.filter(o=>o!=s).map(o=>seatValue(g,o));
  const place=g.fin.indexOf(s);
  return seatValue(g,s)-(others.length?Math.max(...others)*.3+others.reduce((a,b)=>a+b,0)/others.length*.25:0)+(place>=0?20000-place*5000:0);
}
// average value for seat `me` after opponent `o` plays its best reply to each dice number
function afterReply(g,me,o){
  let total=0;
  for(let r=1;r<=6;r++){
    const q=copy(g);q.turn=q.seats.indexOf(o);q.roll=r;
    let best=null,bestOwn=-Infinity;
    for(const k of movable(q,o)){
      const n=copy(q);apply(n,o,k);
      const own=value(n,o);
      if(own>bestOwn){bestOwn=own;best=n}
    }
    total+=value(best||q,me);
  }
  return total/6;
}
// simplified copy of the room rules, used only for looking ahead
function apply(g,s,k){
  const p0=g.t[s][k],p=g.t[s][k]=p0<0?0:p0+g.roll;
  let cap=false;
  if(p<=50&&!SAFE.includes(abs(s,p)))for(const o of g.seats){
    if(o==s)continue;
    const js=[0,1,2,3].filter(j=>{const q=g.t[o][j];return q>=0&&q<=50&&abs(o,q)==abs(s,p)});
    if(js.length==1){g.t[o][js[0]]=-1;cap=true}
  }
  if(g.t[s].every(q=>q==56)&&!g.fin.includes(s))g.fin.push(s);
  return g.roll==6||p==56||cap;
}
export function bestMove(g,doMove){
  const s=g.seats[g.turn];
  let best=null,bestScore=-Infinity;
  for(const k of movable(g,s)){
    const q=copy(g),ev=doMove(q,k)[0],now=value(q,s); // real rules for our own move
    const opps=q.seats.filter(o=>o!=s&&!q.fin.includes(o));
    let score=now;
    if(opps.length&&!q.fin.includes(s)){
      const replies=opps.map(o=>afterReply(q,s,o));
      score=now*.55+replies.reduce((a,b)=>a+b,0)/replies.length*.45;
    }
    if(ev.cap.some(c=>c[0]!=s))score+=90;
    if(q.winner==null&&q.seats[q.turn]==s)score+=110; // extra turn
    if(score>bestScore){bestScore=score;best=k}
  }
  return best;
}

// ---------- quick messages / emoji (same index order as chat.js) ----------
const e=(...a)=>a.map(i=>({k:'e',i})),m=(...a)=>a.map(i=>({k:'m',i}));
const SAY={
  six:e(7,11,2),
  capture:[...e(2,0,6),...m(6)],
  captured:e(4,3,8),
  saw:[...e(8,5),...m(4)],
  home:e(11,6,5),
  end:[...m(0,5,7),...e(5,10)]
};
// Decide whether one bot says something after these game events
export function botReaction(g,ev,bots){
  const list=bots.filter(b=>g.names[b.seat]);
  if(!list.length)return null;
  const say=(bot,type,chance)=>bot&&Math.random()<chance*(.5+bot.talk)?{bot,...rand(SAY[type])}:null;
  const bySeat=s=>list.find(b=>b.seat===s);
  if(g.winner!=null)return say(rand(list),'end',.7);
  for(const x of ev){
    if(x.e==='roll'&&x.v===6){const r=say(bySeat(x.s),'six',.07);if(r)return r}
    if(x.e!=='move')continue;
    const hit=x.cap.filter(c=>c[0]!==x.s);
    if(hit.length)return say(bySeat(x.s),'capture',.45)||say(bySeat(hit[0][0]),'captured',.4)||say(rand(list.filter(b=>b.seat!==x.s)),'saw',.12);
    if(x.p===56)return say(bySeat(x.s),'home',.35);
  }
  return null;
}
// A real player sent something: sometimes one bot answers
export function botReply(k,i,bots){
  if(!bots.length||Math.random()>.4)return null;
  const msg={0:m(2,0),1:[...m(3),...e(10)],4:[...m(2),...e(2)],5:m(5),6:e(0,2),7:e(10,9)};
  const emo={0:e(0,2),1:e(10,9),2:e(2,10),3:e(0,9),4:e(9,0),5:[...m(2),...e(9)],6:e(6,2),7:e(7),8:e(0,2),9:e(10,9),10:e(10),11:e(5,11)};
  const set=(k==='m'?msg:emo)[i];
  return set?{bot:rand(bots),...rand(set)}:null;
}
