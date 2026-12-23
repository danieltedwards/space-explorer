// Race a sunbeam: in Sol, a ring of sunlight leaves the Sun and spreads out at the real speed of light, sped up 60 times
// (one real minute every second). As it reaches each planet a note gives the real travel time for today's distance:
// about 8 minutes to Earth, over 4 hours to Neptune. The ring follows the game's squeezed orbits, so it touches each
// planet's orbit exactly when real sunlight would get there (scaled by 60).
import {$,T,ADD} from './core.js';
import {S} from './state.js';
import {planetPos} from './solar.js';
import {sfx} from './audio.js';

const SPEED=60,LS=499.005; // seconds of light travel per AU
// real semi-major axis (AU) -> game orbit radius, matching Sol's planet orbits
const MAP=[[0,40],[.387,150],[.723,215],[1,270],[1.524,350],[5.203,600],[9.537,850],[19.19,1080],[30.07,1300]];
const PL=['Mercury','Venus','Earth','Mars','Jupiter','Saturn','Uranus','Neptune'];
function gameR(au){for(let i=1;i<MAP.length;i++)if(au<=MAP[i][0]){const[a0,g0]=MAP[i-1],[a1,g1]=MAP[i];return g0+(g1-g0)*(au-a0)/(a1-a0)}return 1300+(au-30.07)*22}
const hud=document.createElement('div');hud.id='beamT';hud.setAttribute('role','status');hud.setAttribute('aria-live','polite');
hud.innerHTML='<b></b><span></span><button id="beamX" aria-label="Stop the sunbeam">✕</button>';document.body.appendChild(hud);
for(const e of ['pointerdown','click'])hud.addEventListener(e,ev=>ev.stopPropagation());
const fmt=s=>{s=Math.round(s);const h=Math.floor(s/3600),m=Math.floor(s%3600/60),x=s%60;return h?h+' h '+m+' min':m?m+' min '+String(x).padStart(2,'0')+' s':x+' s'};
let run=null;
function ring(){const n=256,p=new Float32Array(n*3);for(let i=0;i<n;i++){const a=i/n*Math.PI*2;p[i*3]=Math.cos(a);p[i*3+2]=Math.sin(a)}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(p,3));const grp=new T.Group();
 for(const [k,o] of [[1,.95],[.994,.55],[.986,.3]]){const l=new T.LineLoop(g,new T.LineBasicMaterial({color:new T.Color(1,.82,.45),transparent:true,opacity:o,blending:ADD,depthWrite:false}));l.scale.setScalar(k);grp.add(l)}
 grp.frustumCulled=false;return grp}
function start(){if(!S.curSys||!S.curSys.sol||!S.sysRoot)return;stop(true);const now=new Date(),stops=PL.map(n=>{const q=planetPos(n,now);return{n,t:Math.hypot(...q)*LS}}).sort((a,b)=>a.t-b.t);
 const g=ring();S.sysRoot.add(g);run={g,t:0,stops,i:0,root:S.sysRoot,note:'Sunlight just left the Sun',noteT:0};hud.classList.add('on');sfx('scanned')}
function stop(quiet){if(!run)return;run.root.remove(run.g);run.g.children.forEach(l=>l.material.dispose());run.g.children[0].geometry.dispose();run=null;if(!quiet)hud.classList.remove('on')}
$('beamX').addEventListener('click',()=>stop());
let last=performance.now();
function tick(now){requestAnimationFrame(tick);const dt=Math.min(.1,(now-last)/1000);last=now;if(!run)return;
 if(!S.curSys||!S.curSys.sol||S.sysRoot!==run.root){stop();return}
 run.t+=dt*SPEED;const au=run.t/LS,R=gameR(au);run.g.scale.set(R,1,R);
 const fade=run.i>=run.stops.length?Math.max(0,1-(run.t-run.stops[run.stops.length-1].t)/(SPEED*6)):1;run.g.children.forEach((l,j)=>l.material.opacity=[.95,.55,.3][j]*fade);
 while(run.i<run.stops.length&&run.t>=run.stops[run.i].t){const s=run.stops[run.i++];if(s.n==='Neptune')S.beamDone=true;run.note='Reached '+s.n+' after '+fmt(s.t)+(s.n==='Neptune'?'. Voyager 1 is about a light-day away.':'');sfx('scanned')}
 hud.firstChild.textContent='Sunlight · '+fmt(run.t)+' real time';hud.children[1].textContent=run.note+' (60× faster)';
 if(fade<=0)stop()}
requestAnimationFrame(tick);
export {start as beamStart,stop as beamStop};
