// Fly home: one press (H, rebindable, or the Home button) warps straight back to the Sun from anywhere in the Milky Way,
// using the same hyperspace warp as fast travel on the star map. Hidden in Sol and outside the Milky Way.
import {$,isTouch} from './core.js';
import {S} from './state.js';
import {startTrans} from './world.js';
import {setLock} from './labels.js';
import {actionOf,keyLabel,onBindsChange} from './keybinds.js';
import {tourEnd} from './tour.js';

const btn=document.createElement('button');btn.id='homeB';document.body.appendChild(btn);
for(const e of ['pointerdown','click'])btn.addEventListener(e,ev=>ev.stopPropagation());
const sol=()=>S.cur&&S.cur.id==='mw'?S.systems.find(s=>s.sol):null;
const avail=()=>S.started&&!S.trans&&!S.gOpen&&!S.mapOpen&&!!sol()&&!(S.mode==='system'&&S.curSys&&S.curSys.sol);
function go(){if(!avail())return;tourEnd();if(S.lock)setLock(null);startTrans('warp',sol())}
const txt=()=>{btn.textContent='Fly home to the Sun'+(isTouch?'':' ('+keyLabel('home')+')')};
btn.addEventListener('click',go);onBindsChange(txt);txt();
addEventListener('keydown',e=>{if(!S.started||S.keysOpen||S.credOpen||S.gOpen||S.mapOpen||(e.target&&e.target.tagName==='INPUT'))return;if(actionOf(e.code)==='home')go()});
// Sits in the right-hand column under the top bar, below the tour and constellation buttons when those show.
function tick(){requestAnimationFrame(tick);const a=avail();btn.style.display=a?'block':'none';if(!a)return;
 let top=$('hudTR').getBoundingClientRect().bottom+12;for(const id of ['tourUI','constB']){const el=$(id);if(el&&getComputedStyle(el).display!=='none'){const r=el.getBoundingClientRect();if(r.height)top=Math.max(top,r.bottom+8)}}
 btn.style.top=top+'px'}
requestAnimationFrame(tick);
