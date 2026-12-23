// Pick up where you left off: the last star system or landmark you were inside in the Milky Way (other than Sol, where
// every launch starts anyway) is saved in spx_last. The start screen then offers "Back to <name>", which launches and
// warps you straight there.
import {$,load,save} from './core.js';
import {S} from './state.js';
import {startTrans} from './world.js';

let last=load('spx_last',null);
const btn=document.createElement('button');btn.id='bResume';btn.style.display='none';
{const go=$('go');go.parentNode.insertBefore(btn,go.nextSibling)}
const find=()=>last&&S.systems.find(s=>s.name===last.n)||null;
function offer(){const s=find();if(!s||S.started){btn.style.display='none';return}
 btn.textContent='Back to '+s.name;btn.title='Launch and warp straight back to '+s.name+', where you were last time';btn.style.display=''}
btn.addEventListener('click',()=>{const s=find();if(!s)return;$('go').click();
 // wait for the launch to settle in the galaxy, then warp
 const t0=performance.now(),wait=()=>{if(S.started&&S.mode==='galaxy'&&!S.trans){startTrans('warp',s);return}if(performance.now()-t0<8000)requestAnimationFrame(wait)};requestAnimationFrame(wait)});
let acc=0,prev=performance.now(),offered=false;
function tick(now){requestAnimationFrame(tick);acc+=now-prev;prev=now;
 if(!offered&&S.systems.length){offered=true;offer()}
 if(acc<2000)return;acc=0;
 if(S.started&&!S.trans&&S.mode==='system'&&S.curSys&&S.cur&&S.cur.id==='mw'){const n=S.curSys.sol?null:S.curSys.name;
  if((last&&last.n)!==n){last=n?{n}:null;save('spx_last',last)}}}
requestAnimationFrame(tick);
