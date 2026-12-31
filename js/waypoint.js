// Waypoint: an arrow on the edge of the screen pointing to your target when it is out of view.
// It shows for the autopilot's target (say, while you look around), and it stays after you take the stick to fly
// there yourself (S.wp, kept by setLock in labels.js). Tap the arrow, or the button, to hand back to the autopilot;
// x (or Esc) clears it. Reaching the target clears it too.
import {$,V3,isTouch} from './core.js';
import {S} from './state.js';
import {ship} from './ship.js';
import {setLock} from './labels.js';
import {fmtAU,realAU} from './realdist.js';

const el=document.createElement('div');el.id='wpA';
el.innerHTML='<button class="wpGo" aria-label="Autopilot to the waypoint"><i></i><b></b><span></span></button><button class="wpX" aria-label="Clear the waypoint">×</button>';
$('labels').after(el);
const go=el.querySelector('.wpGo'),ar=el.querySelector('i'),nm=el.querySelector('b'),ds=el.querySelector('span'),x=el.querySelector('.wpX');
for(const e of ['pointerdown','mousedown','touchstart'])el.addEventListener(e,ev=>ev.stopPropagation(),{passive:true});
go.addEventListener('click',()=>{if(S.wp&&!S.lock)setLock(S.wp)});
x.addEventListener('click',()=>{S.wp=null;el.style.display='none'});

const pv=new V3(),tmp=new V3();
const tgtOf=t=>t&&(t.sys||t.body);
// Is the waypoint still worth showing? Drop it once you arrive or it's no longer in this place.
function check(){const w=S.wp;if(!w)return;
 if(w.body&&(S.mode!=='system'||!S.bodies.includes(w.body)||S.nearBody===w.body)){if(S.nearBody===w.body)S.handFlown=true;S.wp=null}
 else if(w.sys&&(S.mode!=='galaxy'||S.nearSys===w.sys)){if(S.nearSys===w.sys)S.handFlown=true;S.wp=null}}
function distTxt(t){if(t.sys){const ly=t.sys.pos.distanceTo(ship.position)*S.lyU;return (ly<10?ly.toFixed(1):Math.round(ly).toLocaleString())+' ly'}return fmtAU(realAU(t.body))}
let fr=0;
function wpTick(cam,W,H,hudTop){check();const t=S.lock||S.wp,o=tgtOf(t);
 if(!o||S.trans||S.mapOpen||S.gOpen||document.body.classList.contains('photo')){el.style.display='none';return}
 const p=t.sys?pv.copy(t.sys.pos):t.body.obj.getWorldPosition(pv);p.project(cam);
 const sy=(-p.y*.5+.5)*H,on=p.z<1&&Math.abs(p.x)<.94&&Math.abs(p.y)<.94&&sy>hudTop+10;
 if(on){el.style.display='none';return}
 // direction from the middle of the screen (flipped when the target is behind you)
 let dx=p.x*W/2,dy=-p.y*H/2;if(p.z>1){dx=-dx;dy=-dy}if(Math.abs(dx)+Math.abs(dy)<1)dy=1;
 const top=hudTop+34,bot=H-(isTouch?H*.4:120),cx=W/2,cy=Math.min(Math.max(H/2,top),bot),hx=W/2-(isTouch?120:90);
 const k=Math.min(hx/Math.abs(dx||1e-6),(dy<0?cy-top:bot-cy)/Math.abs(dy||1e-6));
 let X=cx+dx*k,Y=cy+dy*k;
 // keep clear of the ship and the buttons at the bottom middle: slide out to the nearer side
 if(Y>cy+20&&Math.abs(X-cx)<W*.3){X=cx+(dx<0?-1:1)*Math.max(W*.3,Math.abs(X-cx));Y=Math.min(Y,bot)}
 el.style.display='flex';el.classList.toggle('ap',!!S.lock);el.style.transform=`translate(${X}px,${Y}px)`;
 ar.style.transform=`rotate(${Math.atan2(Y-cy,X-cx)}rad)`;
 if(nm.textContent!==o.name)nm.textContent=o.name;
 if(fr++%10===0){const s=distTxt(t)+(S.lock?'':(isTouch?' · tap: autopilot':''));if(ds.textContent!==s)ds.textContent=s}}
export {wpTick};
