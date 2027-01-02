// Tips for new explorers: short hints that each show once, when they're useful (the first time you're in the galaxy,
// in a star system, in Sol, after your first scan...). One at a time, at most one every 25 seconds; saved in spx_tips.
// "Hide tips" in the box turns them all off.
import {$,isTouch,load,save} from './core.js';
import {S} from './state.js';
import {keyLabel} from './keybinds.js';
import {scans} from './scan.js';

const seen=new Set(load('spx_tips',[]));
const box=document.createElement('div');box.id='tipT';box.setAttribute('role','status');box.setAttribute('aria-live','polite');
box.innerHTML='<b>Tip</b><span></span><div><button id="tipOk">Got it</button><button id="tipOff">Hide tips</button></div>';document.body.appendChild(box);
for(const e of ['pointerdown','click'])box.addEventListener(e,ev=>ev.stopPropagation());
const k=a=>isTouch?'':' ('+keyLabel(a)+')';
// [id, when to show, text]
const TIPS=[
 ['map',()=>S.mode==='galaxy'&&on>4,()=>isTouch?'Tap Star to open the star map, pick a star and fast-travel there.':'Open the star map'+k('gmap')+' to pick a star and fast-travel there.'],
 ['lock',()=>S.mode==='galaxy'&&!!S.cand&&!S.lock,()=>isTouch?'Tap a name to lock on. The autopilot flies you there.':'Press '+keyLabel('lock')+' or click a name to lock on. The autopilot flies you there.'],
 ['tour',()=>S.mode==='system'&&S.curSys&&S.curSys.sol&&sys>3,()=>'New here? Tour Sol'+k('tour')+' flies you to the highlights and scans each one.'],
 ['dir',()=>S.mode==='system'&&sys>3&&(seen.has('tour')||!(S.curSys&&S.curSys.sol)),()=>'The Directory'+k('dir')+' lists everything in this system. Pick one to fly there.'],
 ['scan',()=>S.mode==='system'&&!!S.nearBody&&scans.size===0,()=>isTouch?'Tap Scan to read real data about what you\'re near.':'Press '+keyLabel('scan')+' to scan what you\'re near and read its real data.'],
 ['photo',()=>scans.size>=2,()=>isTouch?'Tap the camera for photo mode and save a picture.':'Press '+keyLabel('photo')+' for photo mode and save a picture.'],
 ['look',()=>on>40,()=>isTouch?'Put two fingers on the same side of the screen and drag to look around; pinch them to move the camera in or out.':'Hold the right mouse button and drag to look around. Ctrl + scroll moves the camera in or out.'],
 ['time',()=>S.mode==='system'&&sys>20&&!!document.getElementById('timeB')&&document.getElementById('timeB').style.display!=='none',()=>(isTouch?'Tap':'Press '+keyLabel('time')+' or click')+' the ⏱ Live time button to speed up time: planets spin and moons go round at their real speeds.'],
 ['jupiter',()=>S.mode==='system'&&S.curSys&&S.curSys.sol&&!!S.nearBody&&['Jupiter','Io','Europa','Ganymede','Callisto'].includes(S.nearBody.name),()=>'Jupiter\'s four big moons are where they really are tonight. Speed up time to watch their shadows cross the planet.'],
 ['wp',()=>!!S.wp&&!S.lock,()=>'Flying yourself? The amber arrow keeps pointing to '+(S.wp.sys||S.wp.body).name+'. '+(isTouch?'Tap it':'Click it or press '+keyLabel('lock'))+' to hand back to the autopilot, or × to clear it.'],
 ['smap',()=>S.mode==='system'&&sys>30&&seen.has('dir'),()=>'See the whole system from above: '+(isTouch?'open the Directory and tap 🗺 Map.':'press '+keyLabel('smap')+' for the system map.')+' Tap anything on it to fly there.'],
 ['goals',()=>scans.size>=4,()=>'Your Explorer goals and a quick quiz are on the help screen (?). They tick off as you play.'],
 ['home',()=>S.mode==='galaxy'&&S.cur&&S.cur.id==='mw'&&on>60,()=>'Lost? Fly home to the Sun'+k('home')+' from anywhere in the Milky Way.']];
let on=0,sys=0,cool=6,shown=null,left=0,off=!!load('spx_tips_off',false);
function show(t){shown=t[0];seen.add(t[0]);save('spx_tips',[...seen]);box.querySelector('span').textContent=t[2]();box.classList.add('on');left=10}
function hide(){box.classList.remove('on');shown=null;cool=25}
$('tipOk').addEventListener('click',hide);
$('tipOff').addEventListener('click',()=>{off=true;save('spx_tips_off',true);hide()});
let last=performance.now(),acc=0;
function tick(now){requestAnimationFrame(tick);const dt=Math.min(.1,(now-last)/1000);last=now;
 const busy=!S.started||S.trans||S.gOpen||S.mapOpen||S.keysOpen||S.credOpen||document.body.classList.contains('photo');
 if(S.started&&!S.trans){on+=dt;sys=S.mode==='system'?sys+dt:0}
 if(shown){left-=dt;if(left<=0||busy)hide();return}
 if(off||busy)return;cool-=dt;acc+=dt;if(cool>0||acc<.5)return;acc=0;
 for(const t of TIPS){if(seen.has(t[0]))continue;let ok=false;try{ok=t[1]()}catch(e){}if(ok){show(t);break}}
 // sit under the system name, top left
 const tl=document.querySelector('.hud.tl');if(tl)box.style.top=(tl.getBoundingClientRect().bottom+10)+'px'}
requestAnimationFrame(tick);
export {};
