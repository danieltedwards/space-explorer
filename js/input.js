// Keyboard, mouse and touch input, plus HUD and start-screen buttons.
import {$,isTouch} from './core.js';
import {cv} from './renderer.js';
import {ac,audioInit} from './audio.js';
import {S,st} from './state.js';
import {startTrans} from './world.js';
import {setLock} from './labels.js';
import {toggleMap} from './universe-map.js';
import {holoKey,toggleG,warp} from './galaxy-map.js';
import {actionOf,binds,thumbs} from './keybinds.js';

// ===== Input =====
const keys={},clamp=v=>Math.max(-1,Math.min(1,v)),dz=v=>Math.abs(v)<.05?0:Math.sign(v)*Math.min(1,(Math.abs(v)-.05)/.75);
const held=a=>binds[a].some(c=>c&&keys[c]),releaseKeys=()=>{for(const k in keys)keys[k]=false};
let steer=false,mx=innerWidth/2,my=innerHeight/2,tStick={x:0,y:0},tBoost=false;
function setSteer(on){steer=on;$('ret').style.display=on?'block':'none';cv.style.cursor=on?'none':'crosshair';if(!isTouch)$('hint').textContent=on?'Steering. Click again or press Esc to let go':'Click the screen to take the stick'}
function doAct(){const a=S.actState;if(a==='enter')startTrans('enter',S.nearSys);else if(a==='leave')startTrans('leave');else if(a==='cancel')setLock(null);else if(a==='lock'&&S.cand)setLock(S.mode==='galaxy'?{sys:S.cand}:{body:S.cand});else if(a==='resume'&&S.wp)setLock(S.wp)}
// Keys go through the bindings in keybinds.js; Esc is fixed. Ignored while the controls screen is open.
addEventListener('keydown',e=>{if(!S.started||S.keysOpen||S.credOpen||(e.target&&e.target.tagName==='INPUT'))return;keys[e.code]=true;const a=actionOf(e.code);
 if(e.code==='Escape'&&holoKey(e)){}
 else if(e.code==='Escape'){S.mapOpen?toggleMap():S.gOpen?toggleG():S.lock?setLock(null):S.wp?setLock(null):setSteer(false)}
 else if(a==='gmap'){if(S.mapOpen)toggleMap();toggleG()}else if(a==='umap'){if(S.gOpen)toggleG();toggleMap()}else if(a==='jump'&&S.mapOpen&&S.sel)startTrans('jump',S.sel);else if(a==='warp'&&S.gOpen)warp();
 else if(a==='lock'){if(S.lock)setLock(null);else if(S.cand)setLock(S.mode==='galaxy'?{sys:S.cand}:{body:S.cand});else if(S.wp)setLock(S.wp)}
 else if(a==='enter'&&S.mode==='galaxy'&&S.nearSys)startTrans('enter',S.nearSys);else if(a==='leave'&&S.mode==='system')startTrans('leave');
 else if(a==='stop')st.thr=0;
 if(e.code.startsWith('Arrow')||e.code==='Space'||(a&&e.code==='Tab'))e.preventDefault()});
addEventListener('keyup',e=>{keys[e.code]=false});addEventListener('blur',releaseKeys);
cv.addEventListener('click',()=>{if(S.started&&!isTouch)setSteer(!steer)});
addEventListener('mousemove',e=>{mx=e.clientX;my=e.clientY;if(steer)$('ret').style.transform=`translate(${mx}px,${my}px)`});
addEventListener('wheel',e=>{if(S.started&&!S.mapOpen&&!S.gOpen)st.thr=Math.max(0,Math.min(1,st.thr-e.deltaY*.0008))},{passive:true});
// Phone: one half of the screen is a floating steering stick, the other half a vertical throttle slide (thumbs.steer picks the side).
{const z=$('touch'),kn=$('knob'),ps={};
 z.addEventListener('pointerdown',e=>{z.setPointerCapture(e.pointerId);const steering=(e.clientX<innerWidth/2)===(thumbs.steer==='left');ps[e.pointerId]={steering,x:e.clientX,y:e.clientY,thr:st.thr};
  if(steering){kn.style.display='block';kn.style.left=e.clientX+'px';kn.style.top=e.clientY+'px';kn.firstChild.style.transform=''}});
 z.addEventListener('pointermove',e=>{const p=ps[e.pointerId];if(!p)return;
  if(p.steering){const dx=e.clientX-p.x,dy=e.clientY-p.y,l=Math.min(1,Math.hypot(dx,dy)/60),a=Math.atan2(dy,dx);tStick.x=Math.cos(a)*l;tStick.y=Math.sin(a)*l;kn.firstChild.style.transform=`translate(${tStick.x*42}px,${tStick.y*42}px)`}
  else{const v=Math.max(0,Math.min(1.25,p.thr+(p.y-e.clientY)/(innerHeight*.45)));tBoost=v>1.06;st.thr=Math.min(1,v)}});
 const up=e=>{const p=ps[e.pointerId];if(!p)return;delete ps[e.pointerId];if(p.steering){tStick.x=tStick.y=0;kn.style.display='none'}else tBoost=false};
 z.addEventListener('pointerup',up);z.addEventListener('pointercancel',up)}
$('bLeave').addEventListener('click',()=>S.mode==='system'&&startTrans('leave'));
$('bUni').addEventListener('click',()=>{if(S.started){if(S.gOpen)toggleG();toggleMap()}});
$('bStop').addEventListener('click',()=>{if(S.lock)setLock(null);st.thr=0});$('act').addEventListener('click',doAct);
$('bHelp').addEventListener('click',()=>{$('go').textContent='Resume';$('start').classList.remove('hide');setSteer(false)});
$('go').addEventListener('click',()=>{$('start').classList.add('hide');if(isTouch&&!document.fullscreenElement){try{const q=document.documentElement.requestFullscreen&&document.documentElement.requestFullscreen({navigationUI:'hide'});if(q)q.then(()=>screen.orientation&&screen.orientation.lock&&screen.orientation.lock('landscape').catch(()=>{})).catch(()=>{})}catch(e){}}if(!ac)audioInit();else if(ac.state==='suspended')ac.resume();S.started=true});
export {clamp,dz,held,keys,mx,my,releaseKeys,setSteer,steer,tBoost,tStick};
