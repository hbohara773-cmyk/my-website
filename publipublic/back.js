(function(){
const q=s=>document.querySelector(s),ss=[],ms=[];
const oShow=window.show,oOpen=window.openM,oClose=window.closeM;
const scr=()=>(q('.scr.on')||{}).id,isOpen=()=>q('#modal').classList.contains('on');
const guardDepth=6;
function guard(){
let depth=history.state&&history.state.hbBackGuard===true?Number(history.state.depth)||0:0;
depth=Math.max(0,Math.min(guardDepth,depth));
while(depth<guardDepth){depth++;history.pushState({hbBackGuard:true,depth},'',location.href)}
}
window.show=id=>{
const c=scr();
if(id=='home')ss.length=0;
else if(c&&c!=id)ss.push(c);
oShow(id);
};
window.openM=h=>{
if(isOpen())ms.push([...q('#mb').childNodes]);
else ms.length=0;
oOpen(h);
};
window.closeM=()=>{ms.length=0;oClose()};
addEventListener('popstate',()=>{
guard();
const s=scr();
if(isOpen()){
if(ms.length)q('#mb').replaceChildren(...ms.pop());
else closeM();
}else if(s=='game'){
if(G&&G.winner==null)askLeave();
else leave();
}else if(s=='lobby')leave();
else if(s!='home'){
const p=ss.pop()||'home';
if(p=='home')ss.length=0;
oShow(p);
}
});
guard();
})();
