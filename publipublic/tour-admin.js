(function(){
const app=$('#app'),box=document.createElement('div');box.className='card hide';
const btn=document.createElement('button');btn.textContent='Tournament';
$('.tabs').insertBefore(btn,$('.tabs .s'));app.appendChild(box);
let list=[];
const api=async(path,body)=>{const r=await fetch('/tour/admin/'+path,{method:body?'POST':'GET',headers:{Authorization:'Bearer '+K,'content-type':'application/json'},body:body&&JSON.stringify(body)}),j=await r.json().catch(()=>({}));if(!r.ok)throw new Error(j.error||'Error');return j};
const run=f=>f().catch(e=>say(e.message));
btn.onclick=()=>{document.querySelectorAll('.tabs [data-t]').forEach(x=>x.classList.remove('on'));['orders','wd','add','user'].forEach(t=>$('#t-'+t).classList.add('hide'));box.classList.remove('hide');run(load)};
document.querySelectorAll('.tabs [data-t]').forEach(x=>x.addEventListener('click',()=>box.classList.add('hide')));
async function load(){list=(await api('list')).rows;
box.innerHTML='<h2>Tournaments</h2><button data-a="new">Create Tournament</button>'+list.map(t=>`<div class="row"><div><b>${esc(t.name)}</b><br><span class="m">${esc(t.status)}, ${t.players}/${t.max} players</span></div><div>${[['edit','Edit'],['players','Players'],['notify','Send notification'],['open','Open registration'],['round','Start next round'],['live','Resume'],['paused','Pause'],['completed','Close'],['cancelled','Cancel'],['delete','Delete']].map(a=>`<button data-a="${a[0]}" data-id="${t.id}">${a[1]}</button>`).join(' ')}</div></div>`).join('')}
function form(t){const d=t.start?new Date(t.start-new Date().getTimezoneOffset()*60000).toISOString().slice(0,16):'';
const inp=(k,l,type)=>`<label class="m">${l}<input id="f_${k}" type="${type||'text'}" value="${esc(k=='start'?d:t[k])}"></label>`;
const area=(k,l)=>`<label class="m">${l}<textarea id="f_${k}" rows="4" style="width:100%">${esc(t[k])}</textarea></label>`;
const chk=(k,l)=>`<label class="m"><input id="f_${k}" type="checkbox" style="width:auto" ${t[k]?'checked':''}> ${l}</label><br>`;
box.innerHTML=`<h2>${t.id?'Edit':'Create'} Tournament</h2>${inp('name','Name')}${inp('start','Date and time','datetime-local')}<label class="m">Status<select id="f_status">${['draft','upcoming','open','live','paused','completed','cancelled'].map(s=>`<option ${t.status==s?'selected':''}>${s}</option>`).join('')}</select></label>${inp('fee','Entry fee in Rs (0 = Free)','number')}${inp('max','Maximum players','number')}${inp('min_age','Minimum age','number')}${area('prize','Prize')}${area('rules','Rules and terms')}${area('notice','Announcement')}${chk('need_mobile','Ask mobile number')}${chk('need_district','Ask address (province, district, palika, ward)')}<button data-a="save" data-id="${t.id||''}">Save</button> <button data-a="back">Back</button>`}
async function players(id){const rows=(await api('players?id='+id)).rows;
box.innerHTML='<h2>Registered players</h2><button data-a="back">Back</button>'+(rows.map(r=>`<div class="row"><div><b>${esc(r.name)}</b> UID ${esc(r.uid)}<br><span class="m">${esc(r.email)} ${esc(r.mobile)} ${esc(r.district)}<br>Age ${r.age} ${r.guardian?'Guardian: '+esc(r.guardian):''}<br>${esc(r.status)}</span></div><div><button data-a="approved" data-id="${id}" data-u="${esc(r.uid)}">Approve</button> <button data-a="disqualified" data-id="${id}" data-u="${esc(r.uid)}">Disqualify</button></div></div>`).join('')||'<p class="m">No players yet</p>')}
box.onclick=e=>{const b=e.target.closest('[data-a]');if(!b)return;const{a,id,u}=b.dataset,t=list.find(x=>x.id==id);
run(async()=>{if(a=='new')return form({status:'draft',fee:0,max:64,min_age:13});if(a=='edit')return form(t);if(a=='back')return load();if(a=='players')return players(id);if(a=='notify'){const text=prompt('Message to all registered players (English)');if(!text)return;await api('notify',{id,text});return say('Sent')}
if(u){await api('player',{tid:id,uid:u,status:a});return players(id)}
if(a=='save'){const o={id};['name','status','fee','max','min_age','prize','rules','notice'].forEach(k=>o[k]=$('#f_'+k).value);o.start=new Date($('#f_start').value).getTime()||0;o.need_mobile=$('#f_need_mobile').checked;o.need_district=$('#f_need_district').checked;await api('save',o)}
else{if(!confirm(a=='delete'?'Delete this tournament with all players and match history? This cannot be undone.':'Are you sure?'))return;if(a=='delete')await api('delete',{id});else if(a=='round')await api('round',{id});else await api('save',{...t,status:a})}
say('Done');return load()})};
// Live update र Android back
const open_=()=>!box.classList.contains('hide'),inList=()=>!!box.querySelector('[data-a="new"]');
setInterval(()=>{if(!document.hidden&&!$('#app').classList.contains('hide')&&open_()&&inList()){const y=scrollY;load().then(()=>scrollTo(0,y)).catch(()=>{})}},15000);
addEventListener('click',e=>{if(e.isTrusted&&!history.state)history.pushState(1,'')},true);
addEventListener('popstate',e=>{if(e.state||$('#app').classList.contains('hide'))return;
if(open_()&&!inList())run(load);
else if(!$('.tabs [data-t=orders]').classList.contains('on')||open_())$('.tabs [data-t=orders]').click();
else return history.back();
history.go(1)});
})();
