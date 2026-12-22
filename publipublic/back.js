(function(){
const q=s=>document.querySelector(s),ss=[],ms=[];
const oShow=window.show,oOpen=window.openM,oClose=window.closeM;
const scr=()=>(q('.scr.on')||{}).id,isOpen=()=>q('#modal').classList.contains('on');
addEventListener('click',()=>{if(!history.state)history.pushState(1,'')},true);
window.show=id=>{const c=scr(),i=ss.indexOf(id);
if(id=='home')ss.length=0;else if(i>-1)ss.length=i;else if(c&&c!=id&&!['game','tg','vxg','lobby'].includes(c))ss.push(c);
oShow(id)};
window.openM=h=>{if(isOpen())ms.push([...q('#mb').childNodes]);else ms.length=0;oOpen(h)};
window.closeM=()=>{ms.length=0;oClose()};
window.onpopstate=e=>{if(e.state)return;const s=scr();
if(s=='home'&&!isOpen()){history.back();return}
if(s=='game'){if(G&&G.winner==null){isOpen()?closeM():askLeave()}else leave()}
else if(isOpen()){if(ms.length)q('#mb').replaceChildren(...ms.pop());else closeM()}
else if(s=='tg')q('#tx').click();
else if(s=='tour'&&q('#hb'))q('#hb').click();
else if(s=='lobby')leave();
else{const p=ss.pop()||'home';if(p=='home')ss.length=0;oShow(p)}
history.go(1)};
// Live update: टुर्नामेन्ट पेज हरेक १५ सेकेन्डमा आफैँ ताजा हुन्छ
function live(){const t=q('#tour');if(document.hidden||!navigator.onLine||!t||!t.classList.contains('on')||isOpen())return;
const hc=q('#hc');if(hc&&hc.disabled)return;
const y=(t.querySelector('.tl')||{}).scrollTop||0;
const mo=new MutationObserver(()=>{const l=t.querySelector('.tl');if(l)l.scrollTop=y});
mo.observe(t,{childList:true});setTimeout(()=>mo.disconnect(),5000);
const tab=t.querySelector('[data-hub].on');
if(tab){tab.click()}
else if(!q('#hb'))window.show('tour')}
setInterval(live,15000);
document.addEventListener('visibilitychange',live);addEventListener('online',live);
})();
