// Explorer goals: a dozen real things to see and do, ticked off automatically and saved (spx_goals).
// A toast shows each one as it is reached; "Goals" on the start / help screen lists them all.
import {$,load,save} from './core.js';
import {S} from './state.js';
import {scans} from './scan.js';
import {sfx} from './audio.js';

const PLANETS=['Mercury','Venus','Earth','Mars','Jupiter','Saturn','Uranus','Neptune'];
const lm=()=>S.mode==='system'&&S.curSys&&S.curSys.lm;
const GOALS=[
 ['scan1','First scan','Fly close to a planet or moon and scan it.',()=>scans.size>=1],
 ['planets','All eight planets','Scan Mercury, Venus, Earth, Mars, Jupiter, Saturn, Uranus and Neptune.',()=>PLANETS.every(p=>[...scans].some(k=>k.endsWith(':'+p)))],
 ['tour','Grand tour','Finish a guided tour of a star system.',()=>!!S.tourDone],
 ['scan25','Surveyor','Scan 25 objects.',()=>scans.size>=25],
 ['proxima','Next door','Visit Proxima Centauri or Alpha Centauri, the nearest stars to the Sun.',()=>S.mode==='system'&&S.curSys&&/Centauri|Rigil/.test(S.curSys.name)&&!S.curSys.sol],
 ['exo','Other worlds','Visit another star that has real, known planets.',()=>S.mode==='system'&&S.curSys&&S.curSys.real&&!S.curSys.sol&&S.bodies.some(b=>b.body&&!b.moon&&!b.sun)],
 ['nebula','Into the clouds','Fly into a nebula.',()=>{const l=lm();return!!l&&l.kind==='nebula'}],
 ['pulsar','Lighthouse','Visit a pulsar or a magnetar.',()=>{const l=lm();return!!l&&(l.kind==='pulsar'||l.kind==='magnetar')}],
 ['bh','Event horizon','Visit a black hole.',()=>{const l=lm();return!!l&&l.kind==='bh'}],
 ['core','Heart of the galaxy','Reach Sagittarius A*, the black hole at the center of the Milky Way.',()=>{const l=lm();return!!l&&S.curSys.name==='Sagittarius A*'}],
 ['galaxy','Intergalactic','Jump to another galaxy.',()=>!!S.cur&&S.cur.id!=='mw'],
 ['photo','Snapshot','Save a picture in photo mode.',()=>!!S.photoSaved],
 ['voyager','Farthest traveler','Find and scan Voyager 1, the most distant human-made object.',()=>[...scans].some(k=>k.endsWith(':Voyager 1'))],
 ['jwst','Golden mirror','Find and scan the James Webb Space Telescope, 1.5 million km beyond Earth.',()=>[...scans].some(k=>k.endsWith(':James Webb Space Telescope'))]];
const done=new Set(load('spx_goals',[]));
const toast=document.createElement('div');toast.id='goalT';toast.setAttribute('role','status');toast.setAttribute('aria-live','polite');document.body.appendChild(toast);
// list screen, styled like the credits screen
const sec=document.createElement('section');sec.id='goals';sec.setAttribute('aria-label','Explorer goals');
sec.innerHTML='<div class="kcard"><h2>Explorer goals</h2><p class="ksub">Real places to reach and things to do. They tick off by themselves as you play.</p><div id="glist"></div><div class="sbtns"><button id="goalsDone">Done</button></div></div>';
document.body.appendChild(sec);
const gb=document.createElement('button');gb.id='bGoals';{const k=$('bKeys');k.parentNode.insertBefore(gb,k)}
const label=()=>{gb.textContent='Goals '+done.size+'/'+GOALS.length};label();
function render(){$('glist').innerHTML=GOALS.map(([id,t,d])=>'<div class="goal'+(done.has(id)?' ok':'')+'"><i>'+(done.has(id)?'✓':'')+'</i><div><b>'+t+'</b><span>'+d+'</span></div></div>').join('')}
let prevCred=false;
function open(){prevCred=!!S.credOpen;S.credOpen=true;render();sec.classList.add('open');$('goalsDone').focus()}
function close(){S.credOpen=prevCred;sec.classList.remove('open');gb.focus()}
gb.addEventListener('click',open);$('goalsDone').addEventListener('click',close);
addEventListener('keydown',e=>{if(sec.classList.contains('open')&&e.code==='Escape'){e.preventDefault();close()}});
let tq=[],tt=0;
function check(){if(!S.started||S.trans)return;for(const [id,t,,f] of GOALS){if(done.has(id))continue;let ok=false;try{ok=f()}catch(e){}if(ok){done.add(id);save('spx_goals',[...done]);tq.push(t);label()}}}
let last=performance.now(),acc=0;
function tick(now){requestAnimationFrame(tick);const dt=Math.min(.1,(now-last)/1000);last=now;acc+=dt;if(acc>.5){acc=0;check()}
 if(tt>0){tt-=dt;if(tt<=0)toast.classList.remove('on')}
 else if(tq.length){toast.textContent='★ Goal reached: '+tq.shift()+'  ·  '+done.size+' of '+GOALS.length;toast.classList.add('on');tt=4;sfx('goal')}}
requestAnimationFrame(tick);
export {GOALS};
