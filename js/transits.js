// Shadow play: near Jupiter, say when one of its four big moons starts casting its shadow on the planet (a shadow
// transit) or slips into Jupiter's own shadow (an eclipse). Both happen for real every few days; Io's every 1.8 days.
// Speeding time up in Sol (js/timewarp.js) makes them come round fast. Seeing one sets S.shadowSeen (a goal).
import {$,V3} from './core.js';
import {S} from './state.js';
import {ship} from './ship.js';

const GAL=['Io','Europa','Ganymede','Callisto'],J=new V3(),M=new V3(),toSun=new V3(),v=new V3(),was={};let tm=0;
function say(t){const x=$('scanT');if(!x)return;x.textContent=t;x.classList.add('on');clearTimeout(tm);tm=setTimeout(()=>x.classList.remove('on'),6000)}
function check(){if(S.mode!=='system'||!S.curSys||!S.curSys.sol||S.trans)return;
 const jb=S.bodies.find(b=>b.name==='Jupiter');if(!jb)return;jb.obj.getWorldPosition(J);
 const near=ship.position.distanceTo(J)<jb.r*18;toSun.copy(J).negate().normalize();
 for(const n of GAL){const b=S.bodies.find(x=>x.name===n);if(!b)continue;b.obj.getWorldPosition(M);v.copy(M).sub(J);
  const along=v.dot(toSun),perp=Math.sqrt(Math.max(0,v.lengthSq()-along*along)),st=perp<jb.r?(along>0?'transit':'eclipse'):'';
  if(st&&st!==was[n]&&was[n]!==undefined&&near){S.shadowSeen=true;
   say(st==='transit'?n+'\'s shadow is crossing Jupiter. From Earth a telescope shows it as a small black dot.':n+' has slipped into Jupiter\'s shadow: an eclipse. It goes dark until it comes out the other side.')}
  was[n]=st}}
setInterval(check,250);
