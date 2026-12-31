// Guided tour of the current star system: the autopilot flies you from stop to stop, each body is scanned on arrival
// (scan.js) and its info card stays up for a few seconds before the next leg. T starts the tour and skips to the next
// stop while it runs; steering away, throttling up or leaving the system ends it.
// Sol also has themed tours (started from the Directory): spacecraft at work, comets and asteroids, and the dwarf
// planets. Their stops are flown in nearest-next order from wherever you are. Finished themes are saved in spx_tours.
import {$,isTouch,load,save} from './core.js';
import {S,st} from './state.js';
import {setLock} from './labels.js';
import {actionOf,keyLabel,onBindsChange} from './keybinds.js';
import {scanStart} from './scan.js';
import {ship} from './ship.js';
import {V3} from './core.js';
const P=new V3(),near=b=>b.obj.getWorldPosition(P).distanceTo(ship.position)-b.r<b.r*3+10;

// Sol's stops, in order (17): the Sun out to Pluto, with the moons worth a detour.
const SOL_STOPS=['Mercury','Venus','Earth','The Moon','James Webb Space Telescope','Mars','Ceres','Jupiter','Io','Europa','Saturn','Enceladus','Titan','Uranus','Miranda','Neptune','Triton','Pluto'];
// Themed tours in Sol: [id, title, stops]. Stops missing from the scene are skipped.
const THEMES=[
 ['craft','Spacecraft at work',['SOHO','James Webb Space Telescope','Euclid','Parker Solar Probe','BepiColombo','Europa Clipper','JUICE','Hera','OSIRIS-APEX','Hayabusa2','Psyche spacecraft','Lucy','New Horizons','Voyager 2','Voyager 1']],
 ['small','Comets and asteroids',['2P/Encke','3200 Phaethon','Apophis','Bennu','Ryugu','Itokawa','Eros','Didymos and Dimorphos','Vesta','Psyche','67P/Churyumov-Gerasimenko','1P/Halley','3I/ATLAS','2I/Borisov',"1I/'Oumuamua"]],
 ['dwarf','Dwarf planets',['Ceres','Pluto','Charon','Haumea','Makemake','Quaoar','Orcus','Gonggong','Eris','Arrokoth','Sedna']]];
const toursDone=new Set(load('spx_tours',[]));S.toursDone=toursDone.size;
// nearest-next order from the ship, so the legs stay short
function order(list){const out=[],left=[...list];let at=ship.position.clone();
 while(left.length){let bi=0,bd=1e18;left.forEach((b,i)=>{const d=b.obj.getWorldPosition(P).distanceTo(at);if(d<bd){bd=d;bi=i}});const b=left.splice(bi,1)[0];out.push(b);at=b.obj.getWorldPosition(new V3())}
 return out}
const STAY=8;
const ui=document.createElement('div');ui.id='tourUI';ui.innerHTML='<button id="tourB"></button><div id="tourBar"><span id="tourTx"></span><button id="tourN">Next</button><button id="tourX">End</button></div>';
document.body.appendChild(ui);for(const e of ['pointerdown','click'])ui.addEventListener(e,ev=>ev.stopPropagation());
let tour=null;
function stopsFor(){const bs=S.bodies;
 if(S.curSys&&S.curSys.sol)return SOL_STOPS.map(n=>bs.find(b=>b.name===n)).filter(Boolean);
 // elsewhere: planets from the star outward, then the companion stars
 const pl=bs.filter(b=>b.body&&!b.moon&&!b.sun).sort((a,b)=>a.obj.position.length()-b.obj.position.length());
 return pl.concat(bs.filter(b=>b.sun&&b.obj!==S.sunMesh))}
const canTour=()=>S.mode==='system'&&!S.trans&&S.started&&stopsFor().length>=2;
function msg(t){const x=$('scanT');if(!x)return;x.textContent=t;x.classList.add('on');setTimeout(()=>x.classList.remove('on'),3500)}
function go(i){if(!tour)return;if(i>=tour.stops.length){S.tourDone=true;if(tour.theme){toursDone.add(tour.theme);save('spx_tours',[...toursDone]);S.toursDone=toursDone.size}
  end(tour.title?'Tour complete: '+tour.title+', '+tour.stops.length+' stops.':'Tour complete. You visited '+tour.stops.length+' stops in '+S.curSys.name+'.');return}
 tour.i=i;tour.phase='fly';tour.t=0;const b=tour.stops[i];setLock({body:b});label()}
function begin(){if(!canTour()||tour)return;tour={sys:S.curSys,stops:stopsFor(),i:0,phase:'fly',t:0};go(0)}
function beginTheme(id){const th=THEMES.find(t=>t[0]===id);if(!th||!canTour()||!S.curSys.sol)return;if(tour)end();
 const stops=order(th[2].map(n=>S.bodies.find(b=>b.name===n)).filter(Boolean));if(stops.length<2)return;
 tour={sys:S.curSys,stops,i:0,phase:'fly',t:0,theme:id,title:th[1]};go(0)}
const themes=()=>THEMES.map(([id,title,list])=>({id,title,n:list.filter(n=>S.bodies.some(b=>b.name===n)).length,done:toursDone.has(id)}));
function end(m){if(!tour)return;if(tour.phase==='fly'&&S.lock)setLock(null);tour=null;label();if(m)msg(m)}
const next=()=>{if(tour)go(tour.i+1)};
function label(){const K=a=>isTouch?'':' ('+keyLabel(a)+')';$('tourB').textContent='Tour '+(S.curSys?S.curSys.name:'')+K('tour');
 if(tour){const b=tour.stops[tour.i];$('tourTx').textContent=(tour.title||'Tour')+' '+(tour.i+1)+'/'+tour.stops.length+(tour.phase==='fly'?' · flying to ':' · ')+b.name;$('tourN').textContent='Next'+K('tour')}}
$('tourB').addEventListener('click',begin);$('tourN').addEventListener('click',next);$('tourX').addEventListener('click',()=>end('Tour ended.'));
addEventListener('keydown',e=>{if(!S.started||S.keysOpen||S.credOpen||S.gOpen||S.mapOpen||(e.target&&e.target.tagName==='INPUT'))return;
 if(actionOf(e.code)==='tour'){tour?next():begin()}});
onBindsChange(label);
let last=performance.now(),lastShow='';
function tick(now){requestAnimationFrame(tick);const dt=Math.min(.1,(now-last)/1000);last=now;
 if(tour&&(S.mode!=='system'||S.curSys!==tour.sys))end();
 if(tour&&!S.trans){const b=tour.stops[tour.i];
  if(tour.phase==='fly'){
   if(!S.lock){// the autopilot let go: either we arrived, or the player steered away
    if(near(b)){tour.phase='stay';tour.t=0;scanStart(b);label()}else end('Tour ended. You took the controls.')}
   else if(S.lock.body!==b)end()}
  else{tour.t+=dt;if(tour.t>1&&st.thr>.08)end('Tour ended. You took the controls.');else if(tour.t>STAY)next()}}
 const show=!canTour()?'none':(tour?'bar':'btn')+(S.curSys?S.curSys.name:'');
 if(show!==lastShow){lastShow=show;ui.style.display=show==='none'?'none':'block';$('tourB').style.display=show.startsWith('btn')?'':'none';$('tourBar').style.display=show.startsWith('bar')?'flex':'none';label()}}
requestAnimationFrame(tick);
export {begin as tourBegin,beginTheme as tourTheme,end as tourEnd,themes as tourThemes};
