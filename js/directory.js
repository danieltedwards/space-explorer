// System directory: a list of everything in the current star system (B, rebindable, or the Directory button),
// grouped into star, planets, moons, dwarf planets, asteroids, comets, spacecraft and meteor streams, with the
// distance and a tick for each one you have scanned. Pick one and the autopilot flies you there. The search box
// (or / while the list is open) narrows the list by name, kind or group; Enter flies to the first match.
import {$,isTouch} from './core.js';
import {AU,S} from './state.js';
import {ship} from './ship.js';
import {setLock} from './labels.js';
import {actionOf,keyLabel,onBindsChange} from './keybinds.js';
import {tourEnd,tourTheme,tourThemes} from './tour.js';
import {isScanned,widthE} from './scan.js';
import {V3} from './core.js';
import {fmtAU,realAU} from './realdist.js';
import {galilean,skyTonight} from './solar.js';
import {nextApsis,nextEclipses,nextSeason} from './skycal.js';
import {beamStart} from './sunbeam.js';
import {hzInfo,hzShown,hzToggle} from './hz.js';
import {isTemperate,sysType} from './systems.js';
import {smapOpen,smapLabel,smapOnBinds} from './sysmap.js';

const btn=document.createElement('button');btn.id='dirB';btn.setAttribute('aria-haspopup','dialog');document.body.appendChild(btn);
const pan=document.createElement('section');pan.id='dirP';pan.setAttribute('role','dialog');pan.setAttribute('aria-label','Directory');
pan.innerHTML='<header><div><b id="dirT"></b><span id="dirS"></span><button id="dirNext" title="Fly to the closest object you have not scanned yet">Nearest unscanned →</button><button id="dirMap" title="See the whole system from above">🗺 Map</button></div><button id="dirX" aria-label="Close directory">✕</button></header><div id="dirF"><input id="dirQ" type="search" placeholder="Find by name or kind" autocomplete="off" spellcheck="false" enterkeyhint="go" aria-label="Find in this system" aria-controls="dirL"></div><div id="dirL"></div>';
document.body.appendChild(pan);
for(const el of [btn,pan])for(const e of ['pointerdown','click','wheel','touchstart'])el.addEventListener(e,ev=>ev.stopPropagation(),{passive:true});

const GROUPS=[['Star',b=>b.sun],['Spacecraft',b=>b.craft],['Moons',b=>!!b.moon||/^Moon/.test(b.type||'')],['Dwarf and minor planets',b=>/dwarf|kuiper|minor planet/i.test(b.type||'')],
 ['Interstellar visitors',b=>/interstellar/i.test(b.type||'')],['Asteroids',b=>/asteroid/i.test(b.type||'')],['Comets',b=>/comet/i.test(b.type||'')],['Meteor showers',b=>/meteor/i.test(b.type||'')],['Planets',()=>true]];
const ORDER=['Star','Planets','Moons','Dwarf and minor planets','Asteroids','Comets','Interstellar visitors','Spacecraft','Meteor showers'];
const groupOf=b=>GROUPS.find(([,f])=>f(b))[0];
let open=false,rows=[],heads=[],acc=0;const wp=new V3();
const dist=b=>realAU(b);
const fmt=d=>fmtAU(d);
const gal=()=>S.mode==='galaxy';
const avail=()=>S.started&&!S.trans&&!S.gOpen&&!S.mapOpen&&(S.mode==='system'?S.bodies.length>1:gal()&&S.systems&&S.systems.length>1);

// In Sol: what's up in Earth's sky tonight, at the top of the list. Planet names fly you to the planet.
const fmtD=d=>d.toLocaleDateString(undefined,{month:'short',day:'numeric'});
function tonight(L){const k=skyTonight(),box=document.createElement('div');box.id='dirSky';
 const h=document.createElement('h3');h.textContent="Tonight's sky from Earth";box.append(h);
 const line=(t,lab)=>{const p=document.createElement('p');if(lab){const b=document.createElement('b');b.textContent=lab+' ';p.append(b)}p.append(t);box.append(p);return p};
 line(k.moon.ph+', '+k.moon.lit+'% lit'+(k.moon.next?' · '+k.moon.next.n.replace(' moon','').toLowerCase()+' '+fmtD(k.moon.next.d):'')+(k.moon.full&&k.moon.lit<99?' · full '+fmtD(k.moon.full):''),'Moon');
 for(const pl of k.planets){const p=line(pl.when,'');const a=document.createElement('button');a.className='skyp'+(pl.vis?'':' dim');a.textContent=pl.n;
  a.addEventListener('click',()=>{const b=S.bodies.find(x=>x.name===pl.n);if(b)go(b)});p.prepend(a,' ')}
 // Jupiter's big moons as binoculars or a small telescope show them tonight: east on the left, west on the right.
 const jp=k.planets.find(p=>p.n==='Jupiter');if(jp&&jp.vis){const g=galilean(),side=g.filter(m=>!m.hid).sort((a,b)=>a.X-b.X),hid=g.filter(m=>m.hid);
  const p=line('','Jupiter\'s moons');p.classList.add('jm');const row=document.createElement('span');row.className='jrow';
  const L=side.filter(m=>m.X<0),Rt=side.filter(m=>m.X>0),nm=m=>m.n+' '+Math.abs(m.X).toFixed(0);
  row.textContent=(L.map(nm).join(' · ')||'none')+'  ●  '+(Rt.map(nm).join(' · ')||'none');p.append(row,document.createElement('br'),'In binoculars, north up: east left, west right. Numbers: distance in Jupiter radii'+(hid.length?'. Hidden: '+hid.map(m=>m.n+' ('+m.hid+')').join(', '):''))}
 if(k.shower){const days=Math.round((k.shower.d-new Date())/864e5);line((days<=0?'peaking now':'peaks '+fmtD(k.shower.d))+', up to '+k.shower.zhr+' an hour','Meteors: '+k.shower.n)}
 // seasons and eclipses (js/skycal.js)
 const s=nextSeason(),sd=Math.round((new Date(s.d).setHours(0,0,0,0)-new Date().setHours(0,0,0,0))/864e5);
 line(sd<=0?'today: '+s.say+'.':fmtD(s.d)+', in '+sd+' day'+(sd>1?'s':''),sd<=0?s.n:'Next: '+s.n);
 // perihelion / aphelion: a reminder that seasons come from the tilt, not the distance
 const ap=nextApsis();if(ap){const ad=Math.round((new Date(ap.d).setHours(0,0,0,0)-new Date().setHours(0,0,0,0))/864e5),when=ad<=0?'today':fmtD(ap.d)+', in '+ad+' day'+(ad>1?'s':'');
  line(when+', '+ap.km+' million km away. '+(ap.peri?'It is winter in the north then: seasons come from Earth\'s tilt, not its distance.':'It is summer in the north then: seasons come from Earth\'s tilt, not its distance.'),ap.peri?'Earth closest to the Sun':'Earth farthest from the Sun')}
 const fy=e=>e.d.toLocaleDateString(undefined,{month:'short',day:'numeric',year:'numeric',timeZone:'UTC'});
 nextEclipses().forEach((e,i)=>{const kind=e.t.toLowerCase()+' '+e.k+' eclipse',lab=i===0?'Next eclipse':'Next total '+e.k;
  line(fy(e)+(i===0?', '+kind:'')+(e.dur?', '+(e.k==='solar'?'up to ':'')+e.dur:'')+(e.k==='solar'?', seen from '+e.w:', seen wherever the Moon is up'),lab)});
 const bb=document.createElement('button');bb.id='beamB';bb.textContent='☀ Race a sunbeam to Neptune';bb.addEventListener('click',()=>{close();beamStart()});box.append(bb);
 L.append(box)}
// Habitable zone of this star (js/hz.js): its edges in AU, which planets sit inside, and a button to draw it.
const au=a=>a<.1?a.toFixed(3):a<10?a.toFixed(2):Math.round(a).toString();
function habZone(L){const h=hzInfo();if(!h)return;const box=document.createElement('div');box.id='dirHz';
 const t=document.createElement('h3');t.textContent='Habitable zone';const p=document.createElement('p');
 p.textContent=au(h.ai)+' to '+au(h.ao)+' AU from the star, where a rocky planet with air could keep liquid water on its surface. '+
  (h.inside.length?'Inside it: '+h.inside.join(', ')+'.':'No known planet orbits inside it.');
 const b=document.createElement('button');b.id='hzB';const lab=()=>{b.textContent=hzShown()?'Hide the zone':'Show the zone';b.setAttribute('aria-pressed',hzShown())};lab();
 b.addEventListener('click',()=>{hzToggle();lab()});box.append(t,p,b);L.append(box)}
// The system's planets side by side at true relative size, with Earth for scale (outlined). Tap a planet to fly to it.
const SVGNS='http://www.w3.org/2000/svg';
function lineup(L){const pl=S.bodies.filter(b=>groupOf(b)==='Planets').map(b=>({b,w:widthE(b)})).filter(p=>p.w);if(!pl.length)return;
 const sol=S.curSys.sol,list=sol?pl:[...pl,{b:null,w:[1,false]}];const W=300,gap=6,tot=list.reduce((s,p)=>s+p.w[0],0),k=Math.min(56/Math.max(...list.map(p=>p.w[0])),(W-gap*(list.length-1))/tot);
 const box=document.createElement('div');box.id='dirSize';const h=document.createElement('h3');h.textContent='Sizes to scale';box.append(h);
 const H=Math.max(...list.map(p=>p.w[0]))*k+4,svg=document.createElementNS(SVGNS,'svg');svg.setAttribute('viewBox','0 0 '+W+' '+H.toFixed(1));svg.setAttribute('width','100%');svg.setAttribute('role','img');
 let x=0;const used=list.reduce((s,p)=>s+p.w[0]*k,0)+gap*(list.length-1);x=(W-used)/2;
 for(const p of list){const r=Math.max(.9,p.w[0]*k/2),c=document.createElementNS(SVGNS,'circle');c.setAttribute('cx',(x+r).toFixed(1));c.setAttribute('cy',(H-2-r).toFixed(1));c.setAttribute('r',r.toFixed(2));
  if(p.b){c.setAttribute('fill',p.b.name==='Earth'?'#4f8fe0':p.w[1]?'rgba(201,184,160,.55)':'#c9b8a0');c.style.cursor='pointer';c.addEventListener('click',()=>go(p.b))}else{c.setAttribute('fill','none');c.setAttribute('stroke','#4f8fe0');c.setAttribute('stroke-width','1.2')}
  const t=document.createElementNS(SVGNS,'title');t.textContent=(p.b?p.b.name:'Earth, for scale')+': '+(p.w[0]>=10?Math.round(p.w[0]):p.w[0].toFixed(2))+' times Earth\'s width'+(p.w[1]?' (estimated)':'');c.append(t);svg.append(c);x+=p.w[0]*k+gap}
 box.append(svg);const n=document.createElement('p');const est=pl.some(p=>p.w[1]);
 n.textContent=(sol?'Mercury to Neptune, in order from the Sun.':'In order from the star; the outlined circle is Earth.')+(est?' Faded ones are estimated from mass.':'')+' The biggest is '+pl.reduce((a,p)=>p.w[0]>a.w[0]?p:a).b.name+'.';box.append(n);L.append(box)}
// In Sol: themed guided tours (js/tour.js), each flown stop to stop with a scan at every one.
function themed(L){const box=document.createElement('div');box.id='dirTours';const h=document.createElement('h3');h.textContent='Themed tours';box.append(h);
 for(const t of tourThemes()){if(t.n<2)continue;const b=document.createElement('button');b.className='tbtn'+(t.done?' ok':'');b.textContent=(t.done?'✓ ':'')+t.title+' · '+t.n+' stops';
  b.addEventListener('click',()=>{close();tourTheme(t.id)});box.append(b)}
 L.append(box)}
// In flight between the stars: the nearest real stars and landmarks from where you are, with their planets.
// Picking one sets the autopilot, like tapping its label.
const lyTo=s=>s.pos.distanceTo(ship.position)*S.lyU;
const fmtLy=d=>(d<10?d.toFixed(1):Math.round(d).toLocaleString())+' ly';
function renderGal(L){const all=S.systems.map(s=>({s,d:lyTo(s)})).sort((a,b)=>a.d-b.d);
 const pl=s=>s.real?s.real[4].length:s.sol?8:0;
 const groups=[['Nearest stars',all.filter(x=>!x.s.lm).slice(0,20)],['Nearest with known planets',all.filter(x=>!x.s.lm&&pl(x.s)).slice(0,12)],['Nearest landmarks',all.filter(x=>x.s.lm).slice(0,6)]];
 for(const [g,list] of groups){if(!list.length)continue;const h=document.createElement('h3');h.textContent=g;L.append(h);const hd={h,g,rows:[]};heads.push(hd);
  for(const {s} of list){const r=document.createElement('button');r.className='drow';const nm=document.createElement('b'),ty=document.createElement('span'),d=document.createElement('i');
   const n=pl(s),t=s.real?s.real[4].filter(isTemperate).length:0;nm.textContent=s.name;
   let ty0='';try{ty0=sysType(s)}catch(e){}ty.textContent=ty0+(n?' · '+n+' planet'+(n>1?'s':'')+(t?', '+t+' temperate':''):'');d.textContent=fmtLy(lyTo(s));
   r.append(nm,ty,d);r.addEventListener('click',()=>{close();tourEnd();setLock({sys:s})});L.append(r);
   const row={s,d,r,g,key:norm(s.name+' '+ty.textContent+' '+g)};rows.push(row);hd.rows.push(row)}}
 const none=document.createElement('p');none.id='dirNone';none.textContent='Nothing here matches.';L.append(none);filter();
 $('dirT').textContent='Nearby stars';$('dirS').textContent='Closest to you now · real distances';$('dirNext').style.display='none';$('dirMap').style.display='none'}
function render(){const L=$('dirL');L.textContent='';rows=[];heads=[];q.placeholder=gal()?'Filter this list (the star map finds any star)':'Find by name or kind';if(gal()){renderGal(L);return}try{habZone(L)}catch(e){}try{lineup(L)}catch(e){}if(S.curSys&&S.curSys.sol){try{themed(L)}catch(e){}try{tonight(L)}catch(e){}}const by={};for(const b of S.bodies)(by[groupOf(b)]||(by[groupOf(b)]=[])).push(b);
 let n=0;for(const g of ORDER){const list=by[g];if(!list)continue;
  if(g!=='Star'&&g!=='Planets')list.sort((a,b)=>dist(a)-dist(b));
  const h=document.createElement('h3');h.textContent=g+(list.length>1?' · '+list.length:'');L.append(h);const hd={h,g,rows:[]};heads.push(hd);
  for(const b of list){const r=document.createElement('button');r.className='drow';const nm=document.createElement('b'),ty=document.createElement('span'),d=document.createElement('i');
   const sc=isScanned(b);if(sc)n++;nm.textContent=(sc?'✓ ':'')+b.name;r.classList.toggle('ok',sc);ty.textContent=b.type||'';d.textContent=fmt(dist(b));
   r.append(nm,ty,d);r.title=(b.fact||'').slice(0,200);r.addEventListener('click',()=>go(b));L.append(r);const row={b,d,r,g,key:norm(b.name+' '+(b.type||'')+' '+g+' '+initials(b.name))};rows.push(row);hd.rows.push(row)}}
 const none=document.createElement('p');none.id='dirNone';none.textContent='Nothing here matches.';L.append(none);filter()
 $('dirT').textContent=S.curSys.name;$('dirS').textContent=S.bodies.length+' objects · '+n+' scanned';const nb=$('dirNext');nb.style.display=n<S.bodies.length?'':'none';$('dirMap').style.display=''}
// Search: letters and digits only, so "swift tuttle" finds 109P/Swift-Tuttle and "67p" finds 67P/Churyumov-Gerasimenko.
const norm=t=>String(t).toLowerCase().normalize('NFD').replace(/[^a-z0-9]+/g,'');
const initials=n=>n.split(/\s+/).length>2?n.split(/\s+/).map(w=>w[0]).join(''):''; // "jwst" finds the James Webb Space Telescope
const q=$('dirQ');
function filter(){const t=norm(q.value);let any=0;
 for(const r of rows){const on=!t||r.key.includes(t);r.r.style.display=on?'':'none';if(on)any++}
 for(const h of heads){const k=h.rows.filter(r=>r.r.style.display!=='none').length;h.h.style.display=k?'':'none';h.h.textContent=h.g+(k>1?' · '+k:'')}
 for(const id of ['dirSky','dirHz','dirTours','dirSize']){const el=$(id);if(el)el.style.display=t?'none':''}
 const n=$('dirNone');if(n)n.style.display=t&&!any?'block':'none'}
q.addEventListener('input',filter);
q.addEventListener('keydown',e=>{e.stopPropagation();
 if(e.key==='Escape'){e.preventDefault();if(q.value){q.value='';filter()}else{q.blur();close()}}
 else if(e.key==='Enter'){e.preventDefault();const r=rows.find(r=>r.r.style.display!=='none');if(r)r.r.click()}
 else if(e.key==='ArrowDown'){e.preventDefault();const r=rows.find(r=>r.r.style.display!=='none');if(r)r.r.focus()}});
function go(b){close();tourEnd();setLock({body:b})}
function show(){if(!avail())return;open=true;q.value='';render();pan.classList.add('open');btn.setAttribute('aria-expanded','true');const f=pan.querySelector('.drow');if(f&&!isTouch)f.focus({preventScroll:true})}
function close(){if(!open)return;open=false;if(document.activeElement===q)q.blur();pan.classList.remove('open');btn.setAttribute('aria-expanded','false')}
const toggle=()=>open?close():show();
let txtG=null;const txt=()=>{txtG=gal();const n=txtG?'Nearby stars':'Directory';btn.textContent=isTouch?n:n+' ('+keyLabel('dir')+')'};
btn.addEventListener('click',toggle);$('dirX').addEventListener('click',close);
// Nearest unscanned: the closest object here you have not scanned yet, so finishing a system's catalogue is one tap at a time.
const nextB=()=>{let best=null,bd=1/0;for(const b of S.bodies){if(isScanned(b))continue;const d=dist(b);if(d<bd){bd=d;best=b}}return best};
$('dirNext').addEventListener('click',()=>{const b=nextB();if(b)go(b)});
const mapB=$('dirMap');mapB.addEventListener('click',()=>{close();smapOpen()});const mapT=()=>{mapB.textContent=smapLabel()};mapT();smapOnBinds(mapT);onBindsChange(txt);txt();
addEventListener('keydown',e=>{if(!S.started||S.keysOpen||S.credOpen||(e.target&&e.target.tagName==='INPUT'))return;
 if(open&&e.code==='Escape'){e.preventDefault();e.stopImmediatePropagation();close();return}
 if(open&&e.key==='/'){e.preventDefault();e.stopImmediatePropagation();q.focus();return}
 if(S.gOpen||S.mapOpen)return;if(actionOf(e.code)==='dir'){e.preventDefault();toggle()}},{capture:true});

// Sits in the right-hand column under the top bar, below the tour, constellation and home buttons when those show.
let modeWas=null;
function tick(now){requestAnimationFrame(tick);const a=avail()&&!document.body.classList.contains('photo');btn.style.display=a?'block':'none';if(!a){close();return}
 if(txtG!==gal())txt();if(modeWas!==S.mode){if(modeWas&&open)close();modeWas=S.mode}
 let top=$('hudTR').getBoundingClientRect().bottom+12;for(const id of ['tourUI','constB','homeB']){const el=$(id);if(el&&getComputedStyle(el).display!=='none'){const r=el.getBoundingClientRect();if(r.height)top=Math.max(top,r.bottom+8)}}
 btn.style.top=top+'px';
 // phones are short: the panel covers the right-hand column from just under the top bar (it has its own close button)
 pan.style.top=(isTouch||innerHeight<560?$('hudTR').getBoundingClientRect().bottom+8:top+btn.offsetHeight+8)+'px';
 if(open){acc+=1/60;if(acc>.5){acc=0;for(const r of rows)r.d.textContent=r.s?fmtLy(lyTo(r.s)):fmt(dist(r.b))}}}
requestAnimationFrame(tick);
export {show as dirOpen,close as dirClose};
