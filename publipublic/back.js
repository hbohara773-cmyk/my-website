(function(){
const q=s=>document.querySelector(s),ss=[],ms=[];
const oShow=window.show,oOpen=window.openM,oClose=window.closeM;
const scr=()=>(q('.scr.on')||{}).id,isOpen=()=>q('#modal').classList.contains('on');
addEventListener('click',()=>{for(let n=history.state||0;n<8;n++)history.pushState(n+1,'')},true);
window.show=id=>{const c=scr();if(id=='home')ss.length=0;else if(c&&c!=id)ss.push(c);oShow(id)};
window.openM=h=>{if(isOpen())ms.push([...q('#mb').childNodes]);else ms.length=0;oOpen(h)};
window.closeM=()=>{ms.length=0;oClose()};
window.onpopstate=()=>{const s=scr();
if(s=='game'){if(G&&G.winner==null){isOpen()?closeM():askLeave()}else leave()}
else if(isOpen()){if(ms.length)q('#mb').replaceChildren(...ms.pop());else closeM()}
else if(s=='lobby')leave();
else if(s!='home'){const p=ss.pop()||'home';if(p=='home')ss.length=0;oShow(p)}
else if(history.state)history.go(-history.state);
else history.back()};
})();
