// System directory: a list of everything in the current star system (B, rebindable, or the Directory button),
// grouped into star, planets, moons, dwarf planets, asteroids, comets, spacecraft and meteor streams, with the
// distance and a tick for each one you have scanned. Pick one and the autopilot flies you there.
import {$,isTouch} from './core.js';
import {AU,S} from './state.js';
import {ship} from './ship.js';
import {setLock} from './labels.js';
import {actionOf,keyLabel,onBindsChange} from './keybinds.js';
import {tourEnd} from './tour.js';
import {isScanned} from './scan.js';
import {V3} from './core.js';

const btn=document.createElement('button');btn.id='dirB';btn.setAttribute('aria-haspopup','dialog');document.body.appendChild(btn);
const pan=document.createElement('section');pan.id='dirP';pan.setAttribute('role','dialog');pan.setAttribute('aria-label','System directory');
pan.innerHTML='<header><div><b id="dirT"></b><span id="dirS"></span></div><button id="dirX" aria-label="Close directory">✕</button></header><div id="dirL"></div>';
document.body.appendChild(pan);
for(const el of [btn,pan])for(const e of ['pointerdown','click','wheel','touchstart'])el.addEventListener(e,ev=>ev.stopPropagation(),{passive:true});

const GROUPS=[['Star',b=>b.sun],['Spacecraft',b=>b.craft],['Moons',b=>!!b.moon||/^Moon/.test(b.type||'')],['Dwarf and minor planets',b=>/dwarf|kuiper|minor planet/i.test(b.type||'')],
 ['Asteroids',b=>/asteroid/i.test(b.type||'')],['Comets',b=>/comet/i.test(b.type||'')],['Meteor showers',b=>/meteor/i.test(b.type||'')],['Planets',()=>true]];
const ORDER=['Star','Planets','Moons','Dwarf and minor planets','Asteroids','Comets','Spacecraft','Meteor showers'];
const groupOf=b=>GROUPS.find(([,f])=>f(b))[0];
let open=false,rows=[],acc=0;const wp=new V3();
const dist=b=>Math.max(0,b.obj.getWorldPosition(wp).distanceTo(ship.position)-b.r)/AU;
const fmt=d=>d<.01?'here':d<10?d.toFixed(2)+' AU':Math.round(d)+' AU';
const avail=()=>S.started&&S.mode==='system'&&!S.trans&&!S.gOpen&&!S.mapOpen&&S.bodies.length>1;

function render(){const L=$('dirL');L.textContent='';rows=[];const by={};for(const b of S.bodies)(by[groupOf(b)]||(by[groupOf(b)]=[])).push(b);
 let n=0;for(const g of ORDER){const list=by[g];if(!list)continue;
  if(g!=='Star'&&g!=='Planets')list.sort((a,b)=>dist(a)-dist(b));
  const h=document.createElement('h3');h.textContent=g+(list.length>1?' · '+list.length:'');L.append(h);
  for(const b of list){const r=document.createElement('button');r.className='drow';const nm=document.createElement('b'),ty=document.createElement('span'),d=document.createElement('i');
   const sc=isScanned(b);if(sc)n++;nm.textContent=(sc?'✓ ':'')+b.name;r.classList.toggle('ok',sc);ty.textContent=b.type||'';d.textContent=fmt(dist(b));
   r.append(nm,ty,d);r.title=(b.fact||'').slice(0,200);r.addEventListener('click',()=>go(b));L.append(r);rows.push({b,d})}}
 $('dirT').textContent=S.curSys.name;$('dirS').textContent=S.bodies.length+' objects · '+n+' scanned'}
function go(b){close();tourEnd();setLock({body:b})}
function show(){if(!avail())return;open=true;render();pan.classList.add('open');btn.setAttribute('aria-expanded','true');const f=pan.querySelector('.drow');if(f&&!isTouch)f.focus({preventScroll:true})}
function close(){if(!open)return;open=false;pan.classList.remove('open');btn.setAttribute('aria-expanded','false')}
const toggle=()=>open?close():show();
const txt=()=>{btn.textContent=isTouch?'Directory':'Directory ('+keyLabel('dir')+')'};
btn.addEventListener('click',toggle);$('dirX').addEventListener('click',close);onBindsChange(txt);txt();
addEventListener('keydown',e=>{if(!S.started||S.keysOpen||S.credOpen||(e.target&&e.target.tagName==='INPUT'))return;
 if(open&&e.code==='Escape'){e.preventDefault();e.stopImmediatePropagation();close();return}
 if(S.gOpen||S.mapOpen)return;if(actionOf(e.code)==='dir'){e.preventDefault();toggle()}},{capture:true});

// Sits in the right-hand column under the top bar, below the tour, constellation and home buttons when those show.
function tick(now){requestAnimationFrame(tick);const a=avail()&&!document.body.classList.contains('photo');btn.style.display=a?'block':'none';if(!a){close();return}
 let top=$('hudTR').getBoundingClientRect().bottom+12;for(const id of ['tourUI','constB','homeB']){const el=$(id);if(el&&getComputedStyle(el).display!=='none'){const r=el.getBoundingClientRect();if(r.height)top=Math.max(top,r.bottom+8)}}
 btn.style.top=top+'px';
 // phones are short: the panel covers the right-hand column from just under the top bar (it has its own close button)
 pan.style.top=(isTouch||innerHeight<560?$('hudTR').getBoundingClientRect().bottom+8:top+btn.offsetHeight+8)+'px';
 if(open){acc+=1/60;if(acc>.5){acc=0;for(const r of rows)r.d.textContent=fmt(dist(r.b))}}}
requestAnimationFrame(tick);
export {show as dirOpen,close as dirClose};
