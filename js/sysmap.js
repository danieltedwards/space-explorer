// ===== System map: a top-down view of the system you are in =====
// Orbits, where each object is right now, and where your ship is and which way it points. Distances from the star are
// squeezed by a square root so the inner planets and the outer ones both fit. Tap or click an object to fly there.
// Opens from the Directory's Map button or key O. Zoom with the wheel, a pinch or the + and − buttons; drag to pan.
import {$,V3,isTouch} from './core.js';
import {S} from './state.js';
import {ship} from './ship.js';
import {setLock} from './labels.js';
import {actionOf,keyLabel,onBindsChange} from './keybinds.js';
import {tourEnd} from './tour.js';
import {fmtAU,realAU} from './realdist.js';
import {isScanned} from './scan.js';

const pan=document.createElement('section');pan.id='smP';pan.setAttribute('role','dialog');pan.setAttribute('aria-label','System map');
pan.innerHTML='<header><div><b id="smT"></b><span id="smS"></span></div><div id="smZ"><button id="smIn" aria-label="Zoom in">+</button><button id="smOut" aria-label="Zoom out">−</button><button id="smYou">You</button><button id="smAll">All</button><button id="smX" aria-label="Close map">✕</button></div></header><canvas id="smC"></canvas><p id="smH"></p>';
document.body.appendChild(pan);
for(const e of ['pointerdown','click','wheel','touchstart'])pan.addEventListener(e,ev=>ev.stopPropagation(),{passive:true});
const cv=$('smC'),cx=cv.getContext('2d');
let open=false,pts=[],hover=null,zm=1,panX=0,panY=0,follow=false,sysWas=null,lastYou=[0,0];
const ZMAX=40;
const w=new V3(),fwd=new V3();

// What each object is drawn as: planets get rings and names, dwarf planets smaller names, the rest small dots.
const kindOf=b=>b.sun?'star':b.moon||/^Moon/.test(b.type||'')?'moon':b.craft?'craft':/meteor/i.test(b.type||'')?'shower':
 /comet|interstellar/i.test(b.type||'')?'comet':/asteroid/i.test(b.type||'')?'rock':/dwarf|kuiper|minor planet/i.test(b.type||'')?'dwarf':'planet';
const COL={planet:'#cfe6ff',dwarf:'#b9c7d8',rock:'#8c8577',comet:'#8fe0ff',craft:'#ffd27a',shower:'#ff9f7a',star:'#fff2c8'};

function avail(){return S.started&&S.mode==='system'&&!S.trans&&S.bodies&&S.bodies.length>1&&!S.gOpen&&!S.mapOpen}
function show(){if(!avail())return;if(sysWas!==S.curSys){sysWas=S.curSys;zm=1;panX=panY=0;follow=false}open=true;pan.classList.add('open');S.smapOpen=true;hint();draw()}
function close(){if(!open)return;open=false;S.smapOpen=false;pan.classList.remove('open')}
const toggle=()=>open?close():show();
const hint=()=>{$('smH').textContent=(isTouch?'Tap':'Click')+' an object to fly there · '+(isTouch?'pinch to zoom, drag to move':'scroll to zoom, drag to move')+' · distances from the star are squeezed to fit'+(isTouch?'':' · O or Esc closes')};

function layout(){const r=cv.getBoundingClientRect(),dpr=Math.min(2,devicePixelRatio||1);
 if(cv.width!==Math.round(r.width*dpr)||cv.height!==Math.round(r.height*dpr)){cv.width=Math.round(r.width*dpr);cv.height=Math.round(r.height*dpr)}
 return {W:r.width,H:r.height,dpr}}

function draw(){if(!open)return;requestAnimationFrame(draw);if(!avail()){close();return}
 const {W,H,dpr}=layout();cx.setTransform(dpr,0,0,dpr,0,0);cx.clearRect(0,0,W,H);
 const sun=S.bodies.find(b=>b.sun),c0=sun?sun.obj.getWorldPosition(new V3()):new V3();
 const all=S.bodies.map(b=>{const k=kindOf(b);if(k==='moon'||k==='star')return null;b.obj.getWorldPosition(w);const x=w.x-c0.x,z=w.z-c0.z;return{b,k,x,z,d:Math.hypot(x,z)}}).filter(Boolean);
 // the map reaches a little past the farthest planet (far enough for Pluto and the Kuiper belt in Sol); anything farther
 // (Sedna, Eris, the Voyagers) sits on the dashed rim in the right direction
 const main=all.filter(p=>p.k==='planet'||p.k==='dwarf'),pl=all.filter(p=>p.k==='planet');
 const rmax=pl.length?Math.max(...pl.map(p=>p.d))*1.35:Math.max(1,...all.map(p=>p.d))*1.08;
 const R=Math.min(W,H)/2-18,sc=d=>R*Math.sqrt(Math.min(d,rmax)/rmax)*zm;
 // zoom and pan: map points are measured from the star, then scaled by zm around the point (panX, panY) at the centre
 if(follow){panX=lastYou[0];panY=lastYou[1]}
 const ox=W/2-panX*zm,oy=H/2-panY*zm;
 const place=(x,z)=>{const d=Math.hypot(x,z),s=d>0?sc(d)/d:0;return[ox+x*s,oy+z*s,d>rmax]};
 // rim and orbit rings
 cx.strokeStyle='rgba(120,170,230,.25)';cx.lineWidth=1;cx.setLineDash([3,5]);cx.beginPath();cx.arc(ox,oy,R*zm,0,7);cx.stroke();cx.setLineDash([]);
 for(const p of main){cx.strokeStyle=p.k==='planet'?'rgba(140,190,255,.32)':'rgba(140,190,255,.14)';cx.beginPath();cx.arc(ox,oy,sc(p.d),0,7);cx.stroke()}
 // the star
 const g=cx.createRadialGradient(ox,oy,0,ox,oy,14);g.addColorStop(0,'#fff8e0');g.addColorStop(.35,'rgba(255,220,150,.9)');g.addColorStop(1,'rgba(255,200,120,0)');
 cx.fillStyle=g;cx.beginPath();cx.arc(ox,oy,14,0,7);cx.fill();
 pts=[];if(sun)pts.push({b:sun,sx:ox,sy:oy,k:'star'});
 const lock=S.lock&&S.lock.body;
 const order={shower:0,craft:1,comet:2,rock:3,dwarf:4,planet:5};all.sort((a,b)=>order[a.k]-order[b.k]);
 cx.font='12px Inter,system-ui,sans-serif';cx.textBaseline='middle';
 for(const p of all){const [sx,sy,rim]=place(p.x,p.z);pts.push({b:p.b,sx,sy,k:p.k});
  const big=p.k==='planet',rad=big?4.5:p.k==='dwarf'?3:p.k==='shower'?2.5:2;
  cx.fillStyle=COL[p.k];cx.globalAlpha=rim?.55:big||p.k==='dwarf'?1:.75;
  if(p.k==='shower'){cx.strokeStyle=COL.shower;cx.lineWidth=1.2;cx.beginPath();cx.arc(sx,sy,rad+1,0,7);cx.stroke()}
  else if(p.k==='craft'){cx.fillRect(sx-2,sy-2,4,4)}
  else{cx.beginPath();cx.arc(sx,sy,rad,0,7);cx.fill()}
  cx.globalAlpha=1;
  if(isScanned(p.b)&&(big||p.k==='dwarf')){cx.strokeStyle='rgba(140,255,190,.8)';cx.lineWidth=1;cx.beginPath();cx.arc(sx,sy,rad+3,0,7);cx.stroke()}
  if(sx<-20||sy<-20||sx>W+20||sy>H+20)continue;
  if(big||(p.k==='dwarf'&&(W>500||zm>1.5))||zm>=6){cx.fillStyle=big?'rgba(220,235,255,.95)':p.k==='dwarf'?'rgba(190,205,225,.7)':'rgba(190,205,225,.55)';cx.fillText(p.b.name,sx+rad+4,sy)}}
 // the locked target
 if(lock){const p=pts.find(q=>q.b===lock);if(p){cx.strokeStyle='#ffd27a';cx.lineWidth=1.5;cx.beginPath();cx.arc(p.sx,p.sy,10,0,7);cx.stroke()}}
 // your ship: an arrow pointing the way you are flying
 ship.getWorldPosition(w);const [sx,sy,rim]=place(w.x-c0.x,w.z-c0.z);lastYou=[(sx-ox)/zm,(sy-oy)/zm];fwd.set(0,0,-1).applyQuaternion(ship.quaternion);
 const a=Math.atan2(fwd.z,fwd.x);cx.save();cx.translate(sx,sy);cx.rotate(a);cx.fillStyle='#ffb347';cx.strokeStyle='#201000';cx.lineWidth=1;
 cx.beginPath();cx.moveTo(11,0);cx.lineTo(-7,-6.5);cx.lineTo(-3,0);cx.lineTo(-7,6.5);cx.closePath();cx.fill();cx.stroke();cx.restore();
 cx.fillStyle='#ffb347';cx.fillText('You'+(rim?' (off the map)':''),sx+12,sy+12);
 // hovered object (desktop)
 if(hover){const p=pts.find(q=>q.b===hover);if(p){const t=hover.name+' · '+(hover.type||'')+' · '+fmtAU(realAU(hover))+' from you';
  const tw=cx.measureText(t).width+14,tx=Math.min(W-tw-4,Math.max(4,p.sx-tw/2)),ty=p.sy>34?p.sy-30:p.sy+14;
  cx.fillStyle='rgba(6,12,24,.92)';cx.strokeStyle='rgba(120,170,230,.5)';cx.beginPath();cx.rect(tx,ty,tw,22);cx.fill();cx.stroke();cx.fillStyle='#e8f1ff';cx.fillText(t,tx+7,ty+11)}}
 $('smT').textContent=S.curSys.name+' from above';$('smS').textContent=main.filter(p=>p.k==='planet').length+' planets'+(all.length>main.length?' · '+(all.length)+' objects shown':'')}

// pick the nearest object to a screen point (planets win ties; a wider reach for fingers)
function pick(e){const r=cv.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top,reach=isTouch||e.pointerType==='touch'?26:14;
 let best=null,bd=reach;for(const p of pts){const d=Math.hypot(p.sx-x,p.sy-y)-(p.k==='planet'?4:p.k==='dwarf'?2:0);if(d<bd){bd=d;best=p}}return best&&best.b}
// Zoom keeps the point under the cursor (or between the fingers) still.
function zoomAt(f,x,y){const r=cv.getBoundingClientRect(),W=r.width,H=r.height,nz=Math.max(1,Math.min(ZMAX,zm*f));if(nz===zm)return;
 const mx=panX+(x-W/2)/zm,my=panY+(y-H/2)/zm;zm=nz;panX=mx-(x-W/2)/zm;panY=my-(y-H/2)/zm;follow=false;if(zm===1)panX=panY=0}
const ptrs=new Map();let moved=0,pinch0=0;
cv.addEventListener('pointerdown',e=>{cv.setPointerCapture&&cv.setPointerCapture(e.pointerId);ptrs.set(e.pointerId,[e.clientX,e.clientY]);moved=0;
 if(ptrs.size===2){const [a,b]=[...ptrs.values()];pinch0=Math.hypot(a[0]-b[0],a[1]-b[1])}});
cv.addEventListener('pointermove',e=>{const p=ptrs.get(e.pointerId);
 if(!p){hover=pick(e);cv.style.cursor=hover?'pointer':'default';return}
 const dx=e.clientX-p[0],dy=e.clientY-p[1];ptrs.set(e.pointerId,[e.clientX,e.clientY]);moved+=Math.abs(dx)+Math.abs(dy);
 if(ptrs.size===2){const [a,b]=[...ptrs.values()],d=Math.hypot(a[0]-b[0],a[1]-b[1]),r=cv.getBoundingClientRect();if(pinch0>0)zoomAt(d/pinch0,(a[0]+b[0])/2-r.left,(a[1]+b[1])/2-r.top);pinch0=d;moved+=99}
 else if(ptrs.size===1&&moved>6&&zm>1){panX-=dx/zm;panY-=dy/zm;follow=false;cv.style.cursor='grabbing'}});
const up=e=>{ptrs.delete(e.pointerId);if(ptrs.size<2)pinch0=0};
cv.addEventListener('pointerup',up);cv.addEventListener('pointercancel',up);
cv.addEventListener('pointerleave',()=>{if(!ptrs.size)hover=null});
cv.addEventListener('wheel',e=>{e.preventDefault();const r=cv.getBoundingClientRect();zoomAt(Math.exp(-e.deltaY*.0015),e.clientX-r.left,e.clientY-r.top)},{passive:false});
cv.addEventListener('click',e=>{if(moved>8)return;const b=pick(e);if(!b)return;close();tourEnd();setLock({body:b})});
const zb=f=>{const r=cv.getBoundingClientRect();zoomAt(f,r.width/2,r.height/2)};
$('smIn').addEventListener('click',()=>zb(2));$('smOut').addEventListener('click',()=>zb(.5));
$('smYou').addEventListener('click',()=>{if(zm<4)zm=8;follow=true});
$('smAll').addEventListener('click',()=>{zm=1;panX=panY=0;follow=false});
$('smX').addEventListener('click',close);
addEventListener('keydown',e=>{if(!S.started||S.keysOpen||S.credOpen||(e.target&&e.target.tagName==='INPUT'))return;
 if(open&&e.code==='Escape'){e.preventDefault();e.stopImmediatePropagation();close();return}
 if(open&&(e.key==='+'||e.key==='=')){e.preventDefault();zb(2);return}if(open&&(e.key==='-'||e.key==='_')){e.preventDefault();zb(.5);return}
 if(actionOf(e.code)==='smap'&&(open||avail())){e.preventDefault();toggle()}},{capture:true});
// leaving the system, or opening the star or universe map, closes it
let modeWas=null;(function tick(){requestAnimationFrame(tick);if(open&&(modeWas!==S.mode||document.body.classList.contains('photo')))close();modeWas=S.mode})();
const label=()=>isTouch?'🗺 Map':'🗺 Map ('+keyLabel('smap')+')';
export {show as smapOpen,close as smapClose,toggle as smapToggle,label as smapLabel,onBindsChange as smapOnBinds};
