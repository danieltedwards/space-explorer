// Explorer goals: real things to see and do, ticked off automatically and saved (spx_goals).
// A toast shows each one as it is reached; "Goals" on the start / help screen lists them all.
import {$,T,V3,load,save} from './core.js';
import {ship} from './ship.js';
import {sysCon} from './skyspot.js';
import {S} from './state.js';
import {scans} from './scan.js';
import {isTemperate} from './systems.js';
import {NEAR} from './near-stars.js';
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
 ['jwst','Golden mirror','Find and scan the James Webb Space Telescope, 1.5 million km beyond Earth.',()=>[...scans].some(k=>k.endsWith(':James Webb Space Telescope'))],
 ['moons','Moon hunter','Scan 12 different moons.',()=>MOONS.filter(m=>has(m)).length>=12],
 ['dwarfs','Small worlds','Scan the dwarf planets Ceres, Pluto, Eris, Makemake and Haumea.',()=>DWARFS.every(has)],
 ['beam','Speed of light','Race a sunbeam all the way to Neptune (Directory in Sol).',()=>!!S.beamDone],
 ['hop','Star hopper','Visit 10 different star systems or landmarks.',()=>visits.size>=10],
 ['samples','Sample return','Scan Bennu, Ryugu and Itokawa, the asteroids spacecraft brought pieces home from.',()=>['Bennu','Ryugu','Itokawa'].every(has)],
 ['quiz','Quiz whiz','Get 10 answers in a row right in the quick quiz on this screen.',()=>(S.quizBest||0)>=10],
 ['themes','Tour guide','Finish all three themed tours of Sol: spacecraft, comets and asteroids, and dwarf planets (Directory in Sol).',()=>(S.toursDone||0)>=3],
 ['craft','Mission control','Scan the six spacecraft at work among the planets: Parker, Europa Clipper, JUICE, Lucy, Psyche and Hera.',()=>CRAFT.every(has)],
 ['comets','Comet chaser','Scan 8 different comets.',()=>COMETS.filter(has).length>=8],
 ['interstellar','From another star','Scan all three interstellar visitors: \'Oumuamua, Borisov and 3I/ATLAS.',()=>ALIENS.every(has)],
 ['temperate','Second Earths?','Scan 3 known planets with Earth-like temperatures (Temperate on the star map), such as Proxima Cen b or TRAPPIST-1 e.',()=>tempN()>=3],
 ['methods','Planet hunter','Scan a planet found each of the five ways astronomers find them: wobble (radial velocity), transit, direct imaging, timing and microlensing. AU Mic has three in one system; HR 8799\'s planets were photographed.',()=>methN()>=5],
 ['glow','Red hot','Scan 3 planets hot enough to glow with their own heat (over 800 K), such as HD 189733 b, WASP-12 b or KELT-9 b, the hottest planet known.',()=>hotN()>=3],
 ['helio','Interstellar space','Fly out of Sol past the heliopause, about 120 AU from the Sun, where Voyager 1 crossed in 2012.',()=>!!S.helioOut],
 ['shadow','Shadow play','Near Jupiter, watch one of its big moons cast a shadow on the planet, or slip into Jupiter\'s shadow. Tip: speed up time in Sol.',()=>!!S.shadowSeen],
 ['galileo',"Galileo's moons",'Scan Io, Europa, Ganymede and Callisto, the four big moons of Jupiter that Galileo found with his small telescope in 1610.',()=>GAL.every(has)],
 ['oceans','Ocean worlds','Scan Europa, Ganymede, Enceladus and Titan, moons with good evidence of liquid water oceans under their icy crusts.',()=>OCEAN.every(has)],
 ['flybys','Flyby album','Scan the 8 asteroids spacecraft photographed while flying past: Gaspra, Ida, Mathilde, Lutetia, Steins, Toutatis, Dinkinesh and Donaldjohanson.',()=>FLYBY.every(has)],
 ['handfly','Stick pilot','Take the stick from the autopilot and fly yourself the rest of the way to where it was taking you (follow the amber arrow).',()=>!!S.handFlown],
 ['poles','Polar flyover','Fly over Saturn\'s north pole to see its six-sided storm, as Cassini did, and over one of Jupiter\'s poles to see its rings of cyclones, as Juno did.',()=>poles.has('Saturn')&&poles.has('Jupiter')],
 ['skytour','Sky tourist','Visit stars in 5 different constellations. Tip: type a constellation, like Orion or Lyra, into the star map search.',()=>cons.size>=5],
 ['zodiac','Zodiac','Visit a star in each of the 12 zodiac constellations, the band of sky the Sun, Moon and planets move through. NASA\'s K2 mission hunted planets all along it.',()=>ZOD.every(z=>cons.has(z))],
 ['scan100','Cartographer','Scan 100 objects.',()=>scans.size>=100],
 ['solall','Home turf','Scan every object in Sol, our solar system.',()=>S.mode==='system'&&!!S.curSys&&S.curSys.sol&&S.bodies.length>0&&S.bodies.every(b=>has(b.name))]];
// Helpers for the goals above.
const MOONS=['The Moon','Phobos','Deimos','Io','Europa','Ganymede','Callisto','Mimas','Enceladus','Tethys','Dione','Rhea','Titan','Iapetus','Miranda','Ariel','Umbriel','Titania','Oberon','Triton','Charon'];
const DWARFS=['Ceres','Pluto','Eris','Makemake','Haumea'];
const CRAFT=['Parker Solar Probe','Europa Clipper','JUICE','Lucy','Psyche spacecraft','Hera'];
const COMETS=['1P/Halley','109P/Swift-Tuttle','67P/Churyumov-Gerasimenko','2P/Encke','55P/Tempel-Tuttle','12P/Pons-Brooks','Hale-Bopp','2I/Borisov','3I/ATLAS'];
const ALIENS=["1I/'Oumuamua",'2I/Borisov','3I/ATLAS'];
// How far along each counted goal is: [have, need]. Shown as "3 / 8" with a bar on the Goals screen.
const cnt=list=>list.filter(has).length;
// Discovery method of every known planet, by name, for the Planet hunter goal.
let METH=null;const methN=()=>{METH??=new Map(NEAR.flatMap(R=>R[4].filter(p=>p[7]).map(p=>[p[0],p[7]])));const got=new Set();for(const k of scans){if(!k.startsWith('mw:r'))continue;const m=METH.get(k.slice(k.lastIndexOf(':')+1));if(m)got.add(m)}return got.size};
// Planets whose catalogue temperature is high enough to glow (the heat glow in planetMat), for the Red hot goal.
let HOT=null;const hotN=()=>{HOT??=new Set(NEAR.flatMap(R=>R[4].filter(p=>p[5]>=800).map(p=>p[0])));let n=0;for(const k of scans){const i=k.lastIndexOf(':');if(k.startsWith('mw:r')&&HOT.has(k.slice(i+1)))n++}return n};
let TEMP=null;const tempN=()=>{TEMP??=new Set(NEAR.flatMap(R=>R[4].filter(isTemperate).map(p=>p[0])));let n=0;for(const k of scans){const i=k.lastIndexOf(':');if(k.startsWith('mw:r')&&TEMP.has(k.slice(i+1)))n++}return n};
const GAL=['Io','Europa','Ganymede','Callisto'],OCEAN=['Europa','Ganymede','Enceladus','Titan'];
const FLYBY=['Gaspra','Ida','Mathilde','Lutetia','Steins','Toutatis','Dinkinesh','Donaldjohanson'];
const PROG={skytour:()=>[cons.size,5],zodiac:()=>[ZOD.filter(z=>cons.has(z)).length,12],poles:()=>[poles.size,2],flybys:()=>[cnt(FLYBY),8],galileo:()=>[cnt(GAL),4],oceans:()=>[cnt(OCEAN),4],planets:()=>[PLANETS.filter(has).length,8],scan25:()=>[scans.size,25],moons:()=>[cnt(MOONS),12],dwarfs:()=>[cnt(DWARFS),5],hop:()=>[visits.size,10],
 samples:()=>[cnt(['Bennu','Ryugu','Itokawa']),3],themes:()=>[S.toursDone||0,3],quiz:()=>[S.quizBest||0,10],craft:()=>[cnt(CRAFT),6],comets:()=>[cnt(COMETS),8],
 interstellar:()=>[cnt(ALIENS),3],temperate:()=>[tempN(),3],methods:()=>[methN(),5],glow:()=>[hotN(),3],scan100:()=>[scans.size,100]};
function has(n){for(const k of scans)if(k.endsWith(':'+n))return true;return false}
const visits=new Set(load('spx_visits',[]));
// Constellations of the Milky Way systems you've visited (spx_cons; older visits are counted the first time the map loads).
const ZOD=['Aries','Taurus','Gemini','Cancer','Leo','Virgo','Libra','Scorpius','Sagittarius','Capricornus','Aquarius','Pisces'];
const cons=new Set(load('spx_cons',[]));let consInit=false;
function addCon(s){const c=s&&S.cur&&S.cur.id==='mw'?sysCon(s):null;if(c&&!cons.has(c)){cons.add(c);save('spx_cons',[...cons])}}
// Polar flyover: within 30 degrees of the pole (Saturn's north; either of Jupiter's) and within 6 radii of the planet.
const poles=new Set(load('spx_poles',[]));const _q=new T.Quaternion(),_p=new V3(),_d=new V3();
function poleCheck(){const b=S.nearBody;if(S.mode!=='system'||!S.curSys||!S.curSys.sol||!b||!['Jupiter','Saturn'].includes(b.name)||poles.has(b.name))return;
 let m=null;b.obj.traverse(o=>{if(!m&&o.material&&o.material.uniforms&&o.material.uniforms.uSpot)m=o});if(!m)return;
 const c=b.obj.getWorldPosition(_p);_d.copy(ship.position).sub(c);const r=_d.length();if(r>b.r*6)return;_d.divideScalar(r);
 const up=new V3(0,1,0).applyQuaternion(m.getWorldQuaternion(_q)),k=_d.dot(up);
 if(k>.866||(b.name==='Jupiter'&&k<-.866)){poles.add(b.name);save('spx_poles',[...poles])}}
const done=new Set(load('spx_goals',[]));
const toast=document.createElement('div');toast.id='goalT';toast.setAttribute('role','status');toast.setAttribute('aria-live','polite');document.body.appendChild(toast);
// list screen, styled like the credits screen
const sec=document.createElement('section');sec.id='goals';sec.setAttribute('aria-label','Explorer goals');
sec.innerHTML='<div class="kcard"><h2>Explorer goals</h2><p class="ksub">Real places to reach and things to do. They tick off by themselves as you play.</p><div id="glist"></div><div class="sbtns"><button id="goalsDone">Done</button></div></div>';
document.body.appendChild(sec);
const gb=document.createElement('button');gb.id='bGoals';{const k=$('bKeys');k.parentNode.insertBefore(gb,k)}
const label=()=>{gb.textContent='Goals '+done.size+'/'+GOALS.length};label();
function bar(id){const f=PROG[id];if(!f||done.has(id))return'';let [n,k]=f();n=Math.min(n,k);if(!n)return'';return'<em class="gp"><u style="width:'+Math.round(100*n/k)+'%"></u></em><small class="gn">'+n+' / '+k+'</small>'}
function render(){$('glist').innerHTML=GOALS.map(([id,t,d])=>'<div class="goal'+(done.has(id)?' ok':'')+'"><i>'+(done.has(id)?'✓':'')+'</i><div><b>'+t+'</b><span>'+d+'</span>'+bar(id)+'</div></div>').join('')}
let prevCred=false;
function open(){prevCred=!!S.credOpen;S.credOpen=true;render();sec.classList.add('open');$('goalsDone').focus()}
function close(){S.credOpen=prevCred;sec.classList.remove('open');gb.focus()}
gb.addEventListener('click',open);$('goalsDone').addEventListener('click',close);
addEventListener('keydown',e=>{if(sec.classList.contains('open')&&e.code==='Escape'){e.preventDefault();close()}});
let tq=[],tt=0;
function check(){if(!S.started||S.trans)return;for(const [id,t,,f] of GOALS){if(done.has(id))continue;let ok=false;try{ok=f()}catch(e){}if(ok){done.add(id);save('spx_goals',[...done]);tq.push(t);label()}}}
let last=performance.now(),acc=0;
function tick(now){requestAnimationFrame(tick);const dt=Math.min(.1,(now-last)/1000);last=now;acc+=dt;if(acc>.5){acc=0;
  if(S.mode==='system'&&S.curSys&&!S.trans&&!visits.has(S.curSys.name)){visits.add(S.curSys.name);save('spx_visits',[...visits])}
  if(S.mode==='system'&&S.curSys&&!S.trans)addCon(S.curSys);
  if(!consInit&&S.cur&&S.cur.id==='mw'&&S.systems.length){consInit=true;for(const s of S.systems)if(visits.has(s.name))addCon(s)}
  poleCheck();check()}
 if(tt>0){tt-=dt;if(tt<=0)toast.classList.remove('on')}
 else if(tq.length){toast.textContent='★ Goal reached: '+tq.shift()+'  ·  '+done.size+' of '+GOALS.length;toast.classList.add('on');tt=4;sfx('goal')}}
requestAnimationFrame(tick);
export {GOALS};
