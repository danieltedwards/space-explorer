// Phone polish: keeps the screen awake while you play (Screen Wake Lock API, so it doesn't dim mid-tour or on autopilot)
// and gives a short buzz for discoveries (scan done, system complete, goal reached) where the phone supports vibration.
// Both are quietly skipped where the browser doesn't support them (iPhone Safari has no vibration).
import {isTouch} from './core.js';
import {S} from './state.js';

let lock=null;
async function wake(){if(!('wakeLock' in navigator)||lock||document.visibilityState!=='visible'||!S.started)return;
 try{lock=await navigator.wakeLock.request('screen');lock.addEventListener('release',()=>{lock=null})}catch(e){lock=null}}
// The lock drops whenever the tab is hidden; take it again on return. Start once the game starts.
document.addEventListener('visibilitychange',wake);
{const t=setInterval(()=>{if(S.started){clearInterval(t);wake()}},500)}

const PAT={scanned:[30],system:[40,60,40,60,80],goal:[60,50,120]};
function buzz(name){if(!isTouch||!PAT[name]||typeof navigator.vibrate!=='function')return;try{navigator.vibrate(PAT[name])}catch(e){}}
const wakeHeld=()=>!!lock;
export {buzz,wakeHeld};
