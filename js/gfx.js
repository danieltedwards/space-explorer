// Graphics quality and the frame-rate readout. Quality (High / Balanced / Saver, a battery saver) is saved as spx_gfx and read
// at start-up (if the game runs slowly for a while it offers to step down once): it caps the render resolution and how many ray-march steps the black holes and nebulae take, and thins
// the asteroid cloud. A change applies after the game restarts. "Show frame rate" toggles a live FPS readout.
import {$,isTouch,load,save} from './core.js';
import {S} from './state.js';

const Q=['high','balanced','saver'],QN={high:'High',balanced:'Balanced',saver:'Saver'};
const gfx=Object.assign({q:'high',fps:false},load('spx_gfx',{}));if(!Q.includes(gfx.q))gfx.q='high';
const startQ=gfx.q;
// resolution cap (device pixels per CSS pixel) and step multiplier for the quality the game started with
const prCap=()=>({high:isTouch?1.5:2,balanced:isTouch?1.25:1.5,saver:1})[startQ];
const stepK=()=>({high:1,balanced:.75,saver:.5})[startQ];
// start-screen buttons
const sb=$('bCred')&&$('bCred').parentNode,bq=document.createElement('button'),bf=document.createElement('button');bq.id='bGfx';bf.id='bFps';
if(sb){sb.insertBefore(bq,$('bCred'));sb.insertBefore(bf,$('bCred'))}
function txt(){bq.textContent='Graphics: '+QN[gfx.q]+(gfx.q!==startQ?' · on restart':'');bf.textContent=gfx.fps?'Hide FPS':'Show FPS'}
bq.addEventListener('click',()=>{gfx.q=Q[(Q.indexOf(gfx.q)+1)%Q.length];save('spx_gfx',gfx);txt()});
bf.addEventListener('click',()=>{gfx.fps=!gfx.fps;save('spx_gfx',gfx);txt()});txt();
// frame-rate readout, bottom right
const m=document.createElement('div');m.id='fpsM';document.body.appendChild(m);
let n=0,t0=performance.now(),slow=0;
function tick(now){requestAnimationFrame(tick);n++;const dt=now-t0;
 if(dt>=500){const fps=n*1000/dt;n=0;t0=now;slow=fps<30?slow+1:0;m.style.display=gfx.fps?'block':'none';
  if(gfx.fps)m.textContent=Math.round(fps)+' fps · '+QN[startQ]+' · '+(Math.min(devicePixelRatio,prCap())).toFixed(2)+'x';
  // 12 seconds in a row under 30 fps while flying: offer one step down in quality (once per session; "Don't ask again" saves it)
  const flying=S.started&&!S.trans&&!document.body.classList.contains('photo')&&!document.hidden;if(!flying)slow=0;
  if(slow>=24&&!asked&&!gfx.noAsk&&startQ!=='saver'&&gfx.q===startQ)offer(fps)}}
// The offer: a small box under the top bar. Switching saves the next quality level and restarts the game to apply it.
let asked=false;const ob=document.createElement('div');ob.id='gfxOffer';ob.setAttribute('role','status');
ob.innerHTML='<span></span><div><button id="gfxGo"></button><button id="gfxNo">Not now</button><button id="gfxNever">Don\'t ask again</button></div>';document.body.appendChild(ob);
for(const e of ['pointerdown','click','touchstart'])ob.addEventListener(e,ev=>ev.stopPropagation(),{passive:true});
const nextQ=()=>Q[Q.indexOf(startQ)+1];
function offer(fps){asked=true;ob.querySelector('span').textContent='The game is running slowly here (about '+Math.max(2,Math.round(fps))+' frames a second). '+QN[nextQ()]+' graphics should be smoother.';
 $('gfxGo').textContent='Switch to '+QN[nextQ()]+' and restart';ob.classList.add('on')}
const hideOffer=()=>ob.classList.remove('on');
$('gfxGo').addEventListener('click',()=>{gfx.q=nextQ();save('spx_gfx',gfx);location.reload()});
$('gfxNo').addEventListener('click',hideOffer);
$('gfxNever').addEventListener('click',()=>{gfx.noAsk=true;save('spx_gfx',gfx);hideOffer()});
requestAnimationFrame(tick);
export {gfx,prCap,stepK};
