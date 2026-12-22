(function(){
const api=async(path,body)=>{const r=await fetch('/tour/admin/'+path,{method:body?'POST':'GET',headers:{Authorization:'Bearer '+K,'content-type':'application/json'},body:body&&JSON.stringify(body)}),j=await r.json().catch(()=>({}));if(!r.ok)throw new Error(j.error||'Error');return j};
document.head.insertAdjacentHTML('beforeend',`<style>#ta{position:fixed;inset:0;z-index:40;background:#0e0920;overflow:auto;padding:14px 14px 80px}#ta header{display:flex;gap:10px;align-items:center}#ta .g{display:grid;grid-template-columns:1fr 1fr;gap:10px}#ta .c{background:#1b1338;border:1px solid #3b2d6b;border-radius:14px;padding:12px;margin:10px 0}#ta input:not([type=checkbox]),#ta select,#ta textarea{width:100%;box-sizing:border-box;margin:4px 0 10px}#ta input[type=checkbox]{width:auto}#ta .c button{margin:4px 4px 0 0}#msg{z-index:50}#ta progress{width:100%;height:8px}</style>`);
const box=document.createElement('div');box.id='ta';box.className='hide';document.body.appendChild(box);
const btn=document.createElement('button');btn.textContent='Tournament';$('.tabs').insertBefore(btn,$('.tabs .s'));
let list=[],stack=[['home']],seq=0;
const cur=()=>stack[stack.length-1],isOpen=()=>!box.classList.contains('hide');
const B=(a,l,id,u)=>`<button data-a="${a}" data-id="${id||''}" data-u="${esc(u||'')}">${l}</button>`;
const dt=n=>n?new Date(n).toLocaleString():'—';
const local=n=>n?new Date(n-new Date(n).getTimezoneOffset()*60000).toISOString().slice(0,16):'';
const STOP={offline:'Offline Mode',friends:'Friends Room',online:'Online Matchmaking',reg:'Tournament Registration',checkin:'Tournament Check-in',match:'Tournament Match Starting'};
const views={
async home(){list=(await api('list')).rows;const n=s=>list.filter(t=>t.status==s).length;
return ['Tournament Dashboard',`<div class="g">${[['सबै',list.length],['Registration खुला',n('open')],['Live',n('live')],['सकिएको',n('completed')]].map(x=>`<div class="c"><h2>${x[1]}</h2>${x[0]}</div>`).join('')}</div><div class="g">${B('list','All Tournaments')}${B('new','+ Create Tournament')}${B('live','Live Matches')}${B('em','Emergency Control')}</div>`]},
async list(){list=(await api('list')).rows;
return ['All Tournaments',list.map(t=>`<div class="c"><b>${esc(t.name)}</b> · ${esc(t.status)}<br>ID ${t.id} · ${t.players}/${t.max} players<br>Start: ${dt(t.start)}<br>💰 Prize: Rs ${t.prize_rs||0}<br>${B('edit','Edit',t.id)}${B('players','Players',t.id)}${B('matches','Rounds / Matches',t.id)}${B('note','Notify',t.id)}${t.status=='draft'?B('publish','Publish',t.id):''}${B('st','Open reg',t.id,'open')}${B('st','Pause',t.id,'paused')}${B('st','Resume',t.id,'live')}${B('round','Next round',t.id)}${B('st','Complete',t.id,'completed')}${B('st','Cancel',t.id,'cancelled')}${B('del','Delete',t.id)}</div>`).join('')||'<p>कुनै tournament छैन।</p>']},
async form(id){const t=list.find(x=>x.id==id)||{status:'draft',max:64,min_age:13,fee:0,checkin:10,points:'10,7,4,1'};
const f=(k,l,type,v)=>`<label>${l}<input id="f_${k}" type="${type||'text'}" value="${esc(v!==undefined?v:t[k])}"></label>`;
const d=(k,l)=>f(k,l,'datetime-local',local(t[k]));
const a=(k,l)=>`<label>${l}<textarea id="f_${k}" rows="4">${esc(t[k])}</textarea></label>`;
const c=(k,l)=>`<label><input id="f_${k}" type="checkbox" ${t[k]?'checked':''}> ${l}</label><br>`;
const s=(h,x)=>`<div class="c"><h3>${h}</h3>${x}</div>`;
return [id?'Edit Tournament':'Create Tournament',s('1. Basic',f('name','नाम')+a('notice','Description / Announcement'))+s('💰 Prize',f('prize_rs','Prize Pool रकम (Rs) — अंक मात्र','number')+a('prize','Prize बाँडफाँड (1st, 2nd, 3rd)'))+s('2. Schedule',d('reg_open','Registration खुल्ने')+d('reg_close','Registration बन्द हुने')+d('start','Game सुरु')+f('checkin','Check-in (मिनेट)','number'))+s('3. Players',f('max','Maximum players','number')+f('min_age','Minimum age','number')+f('fee','Entry fee Rs (0 = Free)','number')+c('need_mobile','Mobile number माग्ने')+c('need_district','ठेगाना माग्ने'))+s('4. Points र Rules',f('points','Points: 1st,2nd,3rd,4th')+a('rules','Rules (no-show र tie-breaker पनि लेख्नुहोस्)'))+(id?B('save','Save',id):B('save','Save Draft','','draft')+B('save','Publish','','publish'))]},
async players(id){const r=(await api('players?id='+id)).rows;
return ['Players ('+r.length+')',r.map((p,i)=>`<div class="c"><b>Seed ${i+1} · ${esc(p.name)}</b><br>UID ${esc(p.uid)}<br>${esc(p.email)} ${esc(p.mobile)}<br>${esc(p.district)} · Age ${p.age} ${p.guardian?'· Guardian '+esc(p.guardian):''}<br>${esc(p.status)}${p.checked?' · joined':''}<br>${B('pl','Approve',id,'approved:'+p.uid)}${B('pl','Pending',id,'pending:'+p.uid)}${B('pl','Disqualify',id,'disqualified:'+p.uid)}</div>`).join('')||'<p>अहिलेसम्म कोही छैन।</p>']},
async matches(id){const r=await (await fetch('/tour/api/matches?id='+id)).json();
return ['Rounds / Matches',(r.rows||[]).map(m=>`<div class="c"><b>Round ${m.round}</b> · ${esc(m.code)} · ${m.done?'Result':'बाँकी'}<br>${m.players.map((p,i)=>(m.done?i+1+'. ':'• ')+esc(p.name)).join('<br>')}</div>`).join('')||'<p>Match बनेको छैन।</p>']},
async live(){const r=(await api('live')).rows;
return ['Live Tournament Matches',r.map(m=>{const g=m.state;return `<div class="c"><b>${esc(m.name)}</b> · Round ${m.round} · ${esc(m.code)}<br>${g?'Dice: '+(g.rolled?g.roll:'roll बाँकी'):'खेलाडी आउन बाँकी'}${m.players.map((p,i)=>{if(!g)return '<br>'+esc(p.name);const s=g.seats[i];return `<br><br>${g.turn==i?'▶ ':''}<b>${esc(p.name)}</b>${g.out.includes(s)?' (छोड्यो)':''}`+g.t[s].map((q,k)=>`<br>Token ${k+1}: ${q<0?'घरमा':q>=56?'पुग्यो ✅':q+'/56'}<progress max="56" value="${Math.max(0,q)}"></progress>`).join('')}).join('')}</div>`}).join('')||'<p>अहिले live match छैन।</p>']},
async em(){const r=await api('emergency'),s=r.stop;
return ['Emergency Control',`<div class="c"><label>Player लाई देखिने message<textarea id="em_msg" rows="3">${esc(s.msg)}</textarea></label>${Object.entries(STOP).map(([k,l])=>`<label><input id="em_${k}" type="checkbox" ${s[k]?'checked':''}> ${l} रोक्ने</label><br>`).join('')}${B('emsave','Apply')}${B('emall','सबै रोक्ने')}${B('emopen','सबै खोल्ने')}</div><div class="c">${r.log.map(l=>esc(l.text)+' · '+dt(l.created)).join('<br>')}</div>`]}
};
async function render(quiet){const n=++seq,[v,id]=cur(),y=box.scrollTop;
if(!quiet)box.innerHTML='<p>Loading…</p>';
const [title,html]=await views[v](id);if(n!=seq)return;
box.innerHTML=`<header>${B('back','←')}<h2>${title}</h2></header>${html}`;box.scrollTop=quiet?y:0}
const run=p=>p.catch(e=>say(e.message));
const go=(v,id)=>{stack.push([v,id]);return render()};
function back(){if(stack.length>1){stack.pop();run(render())}else box.classList.add('hide')}
btn.onclick=()=>{stack=[['home']];box.classList.remove('hide');run(render())};
box.onclick=e=>{const b=e.target.closest('[data-a]');if(!b)return;const{a,id,u}=b.dataset,t=list.find(x=>x.id==id);
if(a=='back')return back();
run((async()=>{
if(['list','live','em'].includes(a))return go(a);
if(a=='new')return go('form');
if(a=='edit')return go('form',id);
if(a=='players'||a=='matches')return go(a,id);
if(a=='save'){const o={...(t||{status:'draft'}),id};
['name','notice','prize','prize_rs','rules','points','checkin','max','min_age','fee'].forEach(k=>o[k]=$('#f_'+k).value);
['reg_open','reg_close','start'].forEach(k=>o[k]=new Date($('#f_'+k).value).getTime()||0);
o.need_mobile=$('#f_need_mobile').checked;o.need_district=$('#f_need_district').checked;
if(u=='publish'){if(!(o.start>Date.now()))throw new Error('Game सुरु हुने समय भविष्यको राख्नुहोस्');o.status=o.reg_open>Date.now()?'upcoming':'open'}
if(o.reg_close>o.start&&o.start)throw new Error('Registration game सुरु हुनुअघि बन्द हुनुपर्छ');
await api('save',o);say('Saved');stack=[['home'],['list']];return render()}
if(a=='publish'){if(!(t.start>Date.now()))throw new Error('पहिले Edit मा गएर सुरु हुने समय राख्नुहोस्');await api('save',{...t,status:t.reg_open>Date.now()?'upcoming':'open'})}
else if(a=='note'){const text=prompt('Message');if(!text)return;await api('notify',{id,text})}
else if(a=='pl'){const [status,uid]=u.split(':');await api('player',{tid:id,uid,status})}
else if(a.startsWith('em')){const o={msg:$('#em_msg').value};for(const k in STOP)o[k]=a=='emall'||(a=='emsave'&&$('#em_'+k).checked);if(!confirm('Emergency setting लागू गर्ने?'))return;await api('emergency',o)}
else{if(!confirm(a=='del'?'Players र match history सहित delete गर्ने? फिर्ता हुँदैन।':'पक्का हो?'))return;
if(a=='del')await api('delete',{id});else if(a=='round')await api('round',{id});else await api('save',{...t,status:u})}
say('Done');return render(true)})())};
let tickN=0;setInterval(()=>{if(document.hidden||!isOpen())return;const v=cur()[0];tickN++;if(v=='live'||(tickN%3==0&&['home','list','players','matches'].includes(v)))run(render(true))},5000);
addEventListener('click',e=>{if(e.isTrusted&&!history.state)history.pushState(1,'')},true);
addEventListener('popstate',e=>{if(e.state)return;if(!isOpen())return history.back();back();history.go(1)});
})();
