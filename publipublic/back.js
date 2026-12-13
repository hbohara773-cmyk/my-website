(function(){
const q=s=>document.querySelector(s),ss=[],ms=[];
const oShow=window.show,oOpen=window.openM,oClose=window.closeM,oAskLeave=window.askLeave;
const scr=()=>(q('.scr.on')||{}).id,isOpen=()=>q('#modal').classList.contains('on');
let leavePrompt=false;
function guard(){history.pushState({hbBackGuard:true},'',location.href)}
window.show=id=>{
const c=scr();
if(id=='home')ss.length=0;
else if(c&&c!=id)ss.push(c);
oShow(id);
};
window.openM=h=>{
if(isOpen())ms.push({nodes:[...q('#mb').childNodes],leavePrompt});
else ms.length=0;
leavePrompt=false;
oOpen(h);
};
window.closeM=()=>{ms.length=0;leavePrompt=false;oClose()};
window.askLeave=()=>{
oAskLeave();
leavePrompt=Boolean(isOpen()&&scr()=='game'&&G&&G.winner==null);
};
addEventListener('popstate',()=>{
guard();
const s=scr();
if(isOpen()){
if(leavePrompt&&s=='game'&&G&&G.winner==null)leave();
else if(ms.length){const p=ms.pop();q('#mb').replaceChildren(...p.nodes);leavePrompt=p.leavePrompt}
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
