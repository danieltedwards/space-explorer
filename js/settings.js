// Keyboard controls screen: view and rebind keys, reset to defaults. Opened from the start / help screen.
import {$,isTouch} from './core.js';
import {S} from './state.js';
import {ACTIONS,LABEL,RESERVED,binds,clearBind,isDefault,keyLabel,keyName,onBindsChange,resetBinds,setBind,swapThumbs,throttleSide,thumbs} from './keybinds.js';
import {releaseKeys} from './input.js';
import {CC,IMG,SRC} from './credits.js';

// ===== Controls screen =====
const panel=$('keys'),list=$('klist'),msg=$('kmsg');
let cap=null; // slot waiting for a key: {a,slot,btn}
function build(){list.innerHTML='';for(const [a,name] of ACTIONS){const row=document.createElement('div');row.className='krow';
 const n=document.createElement('span');n.textContent=name;row.append(n);
 for(const slot of [0,1]){const b=document.createElement('button');b.className='kslot';b.dataset.a=a;b.dataset.s=slot;b.addEventListener('click',()=>startCap(a,slot,b));row.append(b)}
 list.append(row)}render()}
function render(){for(const b of list.querySelectorAll('.kslot')){const c=binds[b.dataset.a][+b.dataset.s];const waiting=cap&&cap.btn===b;
 b.textContent=waiting?'Press a key…':c?keyName(c):'—';b.classList.toggle('wait',!!waiting);b.classList.toggle('empty',!c&&!waiting);
 b.setAttribute('aria-label',LABEL[b.dataset.a]+(b.dataset.s==='0'?', main key: ':', second key: ')+(c?keyName(c):'none'))}
 $('kReset').disabled=isDefault()}
function startCap(a,slot,btn){cap={a,slot,btn};msg.textContent='Press the new key for '+LABEL[a]+'. Esc cancels, Backspace clears.';render()}
function endCap(note){cap=null;msg.textContent=note||'';render()}
function open(){S.keysOpen=true;releaseKeys();panel.classList.add('open');endCap();list.querySelector('.kslot').focus()}
function close(){S.keysOpen=false;cap=null;releaseKeys();panel.classList.remove('open');$('bKeys').focus()}
addEventListener('keydown',e=>{if(!S.keysOpen)return;
 if(!cap){if(e.code==='Escape'){e.preventDefault();close()}return}
 e.preventDefault();e.stopPropagation();const {a,slot}=cap;
 if(e.code==='Escape')return endCap();
 if(e.code==='Backspace'||e.code==='Delete'){clearBind(a,slot);return endCap(LABEL[a]+': key cleared.')}
 if(!e.code||RESERVED.has(e.code))return;
 const from=setBind(a,slot,e.code);const btn=cap.btn;
 endCap(from?keyName(e.code)+' moved from '+LABEL[from]+' to '+LABEL[a]+'.'+(binds[from][0]?'':' '+LABEL[from]+' now has no key.'):'');btn.focus()},true);
$('bKeys').addEventListener('click',open);$('kDone').addEventListener('click',close);
$('kReset').addEventListener('click',()=>{resetBinds();endCap('Keys reset to the defaults.')});

// ===== Control hints everywhere else (start screen lists, HUD buttons, phone thumb labels) =====
function hints(){
 const k=a=>keyLabel(a),rows=[['Steer','Mouse (click to grab)'],['Throttle',k('throttleUp')+' / '+k('throttleDown')+' or wheel'],['Turn',k('turnLeft')+' / '+k('turnRight')],['Nose up / down',k('pitchUp')+' / '+k('pitchDown')],
  ['Boost',k('boost')+' (hold)'],['Full stop',k('stop')],['Lock on / autopilot',k('lock')],['Enter system',k('enter')],['Leave system',k('leave')],['Star map (hologram)',k('gmap')],['Fast travel (in star map)',k('warp')],['Universe map',k('umap')],['Scan a planet or moon',k('scan')],['Guided tour / next stop',k('tour')],['Constellations (in Sol)',k('const')],['Look around','Right-drag (or Alt + drag)'],['Camera in / out','Ctrl or Shift + scroll'],['Photo mode',k('photo')],['System directory',k('dir')],['Fly home to the Sun',k('home')],['Let go / close','Esc']];
 const fill=(d,rows)=>{d.innerHTML='';for(const [t,v] of rows){const r=document.createElement('div'),b=document.createElement('b');r.textContent=t;b.textContent=v;r.append(b);d.append(r)}};fill($('ctlD'),rows);
 // Phone: labels follow the thumb layout, and the throttle gauge sits on the throttle thumb's side.
 const Up=s=>s[0].toUpperCase()+s.slice(1),sT=Up(thumbs.steer)+' thumb',tT=Up(throttleSide())+' thumb';
 fill($('ctlT'),[['Steer',sT+', drag anywhere'],['Throttle',tT+', slide up or down anywhere'],['Boost','Slide past full throttle and hold'],['Lock on',"Tap a star's name, or the prompt"],
  ['Travel','Star map, tap a star, Fast travel'],['Steer to cancel autopilot',sT],['Scan','Fly close, tap Scan'],['Tour','In a system, tap Tour'],['Look around','Two fingers on one side, drag'],['Camera in / out','Pinch those two fingers'],['Photo','Tap the camera'],['Home','Tap Fly home to the Sun'],['Directory','In a system, tap Directory']]);
 document.body.classList.toggle('thr-left',throttleSide()==='left');
 $('bThumbs').textContent='Steer with '+(thumbs.steer==='left'?'right':'left')+' thumb';$('bThumbs').setAttribute('aria-label','Swap thumbs: steer with your '+(thumbs.steer==='left'?'right':'left')+' thumb instead');
 if(isTouch)$('hint').textContent=sT+' steers, '+tT.toLowerCase()+' throttles';
 for(const el of document.querySelectorAll('kbd[data-k]'))el.textContent=keyLabel(el.dataset.k);
 if(S.keysOpen)render()}
onBindsChange(hints);hints();build();
if(isTouch)$('bKeys').style.display='none';
$('bThumbs').addEventListener('click',swapThumbs);

// ----- Credits screen -----
// Other sources used by the game.
const OTHER=[['Earth','NASA Blue Marble (day) and Black Marble (city lights), public domain, NASA Earth Observatory','https://earthobservatory.nasa.gov/features/BlueMarble'],['Real stars','HYG star database v4.1 (astronexus), CC BY-SA 4.0; distances of far planet hosts from the Open Exoplanet Catalogue (Gaia)','https://github.com/astronexus/HYG-Database'],['Asteroids, Kuiper belt, comets','NASA JPL Small-Body Database and HORIZONS (positions on 1 January 2000), gathered by Eleanor Lutz for her Atlas of Space','https://ssd.jpl.nasa.gov/'],['Meteor showers','Orbits of Halley and Swift-Tuttle from JPL HORIZONS; Tempel-Tuttle and Phaethon from the JPL Small-Body Database',''],['Known exoplanets','NASA Exoplanet Archive, via the Open Exoplanet Catalogue (MIT)','https://exoplanetarchive.ipac.caltech.edu/'],['Earth climate map','Made from Natural Earth coastlines (public domain)','https://www.naturalearthdata.com/'],['Planets today','JPL Keplerian Elements for Approximate Positions of the Major Planets (E. M. Standish)','https://ssd.jpl.nasa.gov/planets/approx_pos.html'],
 ['Working spacecraft, Gonggong, Orcus, Varuna, interstellar visitors','Orbital elements from NASA JPL Horizons (December 2026)','https://ssd.jpl.nasa.gov/horizons/'],
 ['Explored small worlds','Orbital elements from the JPL Small-Body Database, as given on Wikipedia','https://ssd.jpl.nasa.gov/tools/sbdb_lookup.html'],
 ['Scan data sheets','NASA planetary and lunar fact sheets and NASA/JPL mission pages, rounded','https://nssdc.gsfc.nasa.gov/planetary/factsheet/'],
 ['Constellation lines and boundaries','d3-celestial by Olaf Frohn (BSD 3-clause licence)','https://github.com/ofrohn/d3-celestial'],
 ['Habitable zone','Kopparapu et al. 2014, conservative limits','https://doi.org/10.1088/2041-8205/787/2/L29'],
 ['Seasons and eclipses','Meeus, Astronomical Algorithms (solstices, equinoxes); NASA eclipse lists',''],
 ['3D engine','three.js r128 (MIT licence)','https://threejs.org/'],['Positions and distances','Rounded published figures (galactic coordinates and distances)','']];
function buildCred(){const l=$('clist');l.innerHTML='';
 const row=(h,c,href,lic)=>{const d=document.createElement('div');d.className='crow';const b=document.createElement('b');b.textContent=h;const p=document.createElement('span');p.textContent=c;d.append(b,p);
  if(href){const a=document.createElement('a');a.href=href;a.target='_blank';a.rel='noopener';a.textContent='Source';d.append(a)}
  if(lic){const a=document.createElement('a');a.href=CC;a.target='_blank';a.rel='noopener';a.textContent='CC BY 4.0';d.append(a)}l.append(d)};
 for(const k in IMG){const [s,id,what,cr]=IMG[k];row(what,'Credit: '+cr+' · via '+SRC[s][0],SRC[s][1]+id+'/',true)}
 for(const [h,c,u] of OTHER)row(h,c,u,false)}
function openCred(){S.credOpen=true;releaseKeys();if(!$('clist').firstChild)buildCred();$('credits').classList.add('open');$('cDone').focus({preventScroll:true})}
function closeCred(){S.credOpen=false;releaseKeys();$('credits').classList.remove('open');$('bCred').focus()}
$('bCred').addEventListener('click',openCred);$('cDone').addEventListener('click',closeCred);
addEventListener('keydown',e=>{if(S.credOpen&&e.code==='Escape'){e.preventDefault();closeCred()}});

