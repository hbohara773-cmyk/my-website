/* HB Ludo — boot: start everything after all files load */
paint();fit();requestAnimationFrame(draw);
$('#modal').addEventListener('click',e=>{if(e.target.id=='modal')closeM()});
addEventListener('beforeunload',()=>{try{ws&&ws.close()}catch(e){}});
function tournament(){
const d=document.createElement('div');d.className='scr on';d.id='tour';
d.style.cssText='z-index:5;background:radial-gradient(circle at 0 0,rgba(255,0,170,.25),transparent 45%),radial-gradient(circle at 100% 100%,rgba(0,229,255,.25),transparent 45%),#080316';
d.innerHTML='<div class="row"><button class="ib" onclick="this.closest(\'.scr\').remove()">←</button><h2 style="flex:1">Tournament</h2><span style="font-size:30px">🏆</span></div><div class="card"><b style="font-size:20px">Tournament mode</b><p>Knockout brackets with friends. Coming soon.</p></div>';
document.getElementById('app').appendChild(d);fit()}
function startOnline(){if(!players||players.length<2)return toast('Need at least 2 players');const sm={2:[0,2],3:[0,1,2],4:[0,1,2,3]}[players.length];const pl=players.map((p,i)=>({id:p.id,name:p.name,photo:p.photo,seat:sm[i]}));send({a:'start',players:pl})}
