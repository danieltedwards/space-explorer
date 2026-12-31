// Floating name labels in flight, and lock-on.
import {$,V3} from './core.js';
import {ship} from './ship.js';
import {isTemperate} from './systems.js';
import {S} from './state.js';
import {fmtAU,realAU} from './realdist.js';
// Galaxy labels name how many planets a real star is known to have, and flag temperate ones (see isTemperate).
const plTag=s=>{if(s.sol)return ' · 8 planets';const P=s.real&&s.real[4];if(!P||!P.length)return '';const t=P.filter(isTemperate).length;
 return ' · '+P.length+' planet'+(P.length>1?'s':'')+(t?' · '+t+' temperate':'')};

// ===== Labels =====
const LP=[];for(let i=0;i<12;i++){const d=document.createElement('div');d.className='bcn';const n=document.createElement('b');n.style.fontWeight=500;const s=document.createElement('span');d.append(n,s);$('labels').append(d);LP.push({d,n,s,item:null,w:0,h:0})}
function clearLabels(){for(const l of LP){l.item=null;l.d.style.display='none'}}
function assignLabels(){let items=[];const LT=S.lock||S.wp,T0=LT&&(LT.sys||LT.body);
 if(S.mode==='galaxy'){for(const s of S.systems){const d=s.pos.distanceTo(ship.position),tg=s===T0||s===S.cand;if(d<(s.lm?900:170*S.gk)||tg)items.push({name:s.name,p:s.pos,d:s.lm?d*.3:d,sys:s,lm:!!s.lm,tg,near:s===S.nearSys,sub:Math.round(d*S.lyU).toLocaleString()+' ly'+(s.lm?' · '+s.lm.sub:plTag(s))})}
  items.sort((a,b)=>(b.tg-a.tg)||(a.d-b.d));items=items.slice(0,10);if(S.cur.id!=='mw'){const cd=ship.position.length();items.push({name:'Galactic core',p:new V3(),d:cd,sub:Math.round(cd*S.lyU).toLocaleString()+' ly'})}}
 else for(const b of S.bodies){const p=b.obj.getWorldPosition(new V3()),d=Math.max(0,p.distanceTo(ship.position)-b.r),tg=b===T0||b===S.cand;if(b.moon&&d>120&&!tg)continue;items.push({name:b.name,p,d,body:b,tg,near:b===S.nearBody,sub:fmtAU(realAU(b)),obj:b.obj})}
 LP.forEach((l,i)=>{l.item=items[i]||null;l.w=0;if(l.item){l.n.textContent=l.item.name;l.s.textContent=l.item.sub;l.d.classList.toggle('near',!!l.item.near);l.d.classList.toggle('tgt',!!l.item.tg);l.d.classList.toggle('lm',!!l.item.lm);l.d.classList.toggle('pl',!!(l.item.sys&&l.item.sys.real&&l.item.sys.real[4].length))}else l.d.style.display='none'})}
for(const l of LP)l.d.addEventListener('pointerdown',e=>{e.stopPropagation();e.preventDefault();const it=l.item;if(!it||S.trans)return;if(it.sys&&S.mode==='galaxy')setLock({sys:it.sys});else if(it.body)setLock({body:it.body})});
// keepWay: taking the stick cancels the autopilot but keeps its target as a waypoint (see waypoint.js)
function setLock(t,keepWay){S.wp=!t&&keepWay&&S.lock?S.lock:null;S.lock=t;S.cand=null;assignLabels()}
export {LP,assignLabels,clearLabels,setLock};
