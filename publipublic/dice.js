/* HB Ludo — dice: pip rendering */
function die(v){if(!v)return'';const c=$('#dice').style.color||'#fff';return`<div class="die" style="border-color:${c};color:${c}">${[...Array(9)].map((_,i)=>`<i class="${F[v].includes(i)?'p':''}"></i>`).join('')}</div>`}
